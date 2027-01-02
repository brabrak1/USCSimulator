// The browser's connection to the campus server: joining, reconnecting,
// heartbeats, the server's clock, and sending this player's state at a fixed
// rate. No drawing; src/multiplayer/session.js connects it to the game.
//
// Status (status event, and .status):
//   idle          not joined (offline play, or before Explore campus)
//   connecting    joining for the first time
//   online        joined
//   reconnecting  the connection dropped; trying again (play goes on meanwhile)
//   disconnected  gave up reconnecting, or could not join: retry() tries again
//   full          the campus is at capacity (retry() tries again)
//   replaced      this guest joined from another tab or window (no automatic retry)
//   outdated      the server speaks a newer protocol: reload the page
//
// Events (on(name, fn)): status, welcome, add, rm, u, ap, c, count, spawned, err,
// and for the campus students the server runs: nu (updates), nr (out of range), said (an answer);
// who: the students who went into the building the player is in;
// say, unsaid, chat: chat between players (protocol.js);
// pm: where everyone on campus is, for the starting map (only while watchMap(true))
import { PROTOCOL_VERSION, CLOSE } from './protocol.js';
import { NET } from './settings.js';

const OPEN_TIMEOUT = 8000; // ms to wait for a connection to open and the welcome to arrive

// url: the server's WebSocket address. store: createGuestStore(). resume(): the state to carry on from when
// reconnecting mid-play (or null). WebSocketImpl / now / timers: stand-ins for the checks.
export function createNetClient({ url, store, resume = () => null, WebSocketImpl = globalThis.WebSocket, now = () => performance.now(), timers = globalThis, settings = NET }) {
  const listeners = new Map();
  const emit = (name, value) => { for (const fn of listeners.get(name) ?? []) fn(value); };
  let ws = null, status = 'idle', detail = '', joined = false, wanted = false, name = '';
  let tries = 0, droppedAt = 0, retryTimer = null, pingTimer = null, openTimer = null;
  let welcome = null, spawnRequests = new Map(), nextRequest = 1;
  let offset = null, bestRtt = Infinity, rtts = []; // server ms - browser ms, from the quickest recent ping
  let lastPong = 0, seq = 0, correction = 0, lastSent = null, lastSentAt = -Infinity;
  let onJoined = null; // { resolve, reject } of a join() under way
  let mapWanted = false; // the starting map is open: ask for pm on every connection (again after a reconnect)
  const traffic = { sent: 0, received: 0, bytesIn: 0, bytesOut: 0 };

  function setStatus(next, text = '') {
    if (next === status && text === detail) return;
    status = next; detail = text;
    emit('status', { status, detail });
  }

  function send(message) {
    if (!ws || ws.readyState !== 1) return false;
    const text = JSON.stringify(message);
    traffic.sent++; traffic.bytesOut += text.length;
    ws.send(text);
    return true;
  }

  // ---------- connecting ----------
  function connect() {
    clearTimers();
    const reconnecting = joined;
    setStatus(reconnecting ? 'reconnecting' : 'connecting', reconnecting ? 'Reconnecting to the campus…' : 'Connecting to the campus…');
    let socket;
    try { socket = new WebSocketImpl(url); } catch (error) { failed(`The campus server address is not valid (${error.message}).`); return; }
    ws = socket;
    openTimer = timers.setTimeout(() => { if (ws === socket && !welcomedOn(socket)) { socket.close(); lost(socket, 0); } }, OPEN_TIMEOUT);
    socket.onopen = () => {
      if (ws !== socket) return;
      const state = joined ? resume() : null;
      send({ t: 'hello', v: PROTOCOL_VERSION, token: store.token, id: store.browserId, name, ap: store.appearance, ...(state ? { resume: state } : {}) });
    };
    socket.onmessage = (event) => { if (ws === socket) receive(event.data); };
    socket.onclose = (event) => lost(socket, event.code, event.reason);
    socket.onerror = () => { /* followed by close */ };
  }
  const welcomedOn = (socket) => socket.welcomed === true;

  // The connection ended. What happens next depends on why
  function lost(socket, code) {
    if (ws !== socket) return;
    ws = null;
    clearTimers();
    for (const request of spawnRequests.values()) request.reject(new Error('disconnected'));
    spawnRequests.clear();
    if (!wanted) { setStatus('idle'); return; }
    if (code === CLOSE.replaced) { wanted = false; setStatus('replaced', 'You joined the campus from another tab or window.'); fail('replaced', detail); return; }
    if (code === CLOSE.protocol) { wanted = false; setStatus('outdated', 'This page is out of date. Reload it to join the campus.'); fail('outdated', detail); return; }
    if (code === CLOSE.full && !joined) { setStatus('full', fullText()); fail('full', detail); return; }
    if (code === CLOSE.kicked) { wanted = false; setStatus('disconnected', 'Disconnected by the server after too many refused messages.'); fail('kicked', detail); return; }
    if (!joined) { failed('The campus server could not be reached.'); return; }
    // Mid-play: keep trying, with a growing pause, for a while
    if (!droppedAt) droppedAt = now();
    if (now() - droppedAt > settings.reconnect.giveUp * 1000) { setStatus('disconnected', 'Lost the connection to the campus.'); return; }
    const pause = settings.reconnect.delays[Math.min(tries, settings.reconnect.delays.length - 1)];
    tries++;
    setStatus('reconnecting', code === CLOSE.full ? 'The campus is full. Trying again…' : 'Reconnecting to the campus…');
    retryTimer = timers.setTimeout(connect, pause * 1000);
  }
  let fullCapacity = settings.capacity;
  const fullText = () => `The campus is full (${fullCapacity} of ${fullCapacity} players). Try again in a moment.`;
  function failed(text) { setStatus('disconnected', text); fail('unreachable', text); }
  function fail(code, message) { if (onJoined) { onJoined.reject(Object.assign(new Error(message), { code })); onJoined = null; } }

  function clearTimers() {
    timers.clearTimeout(retryTimer); timers.clearTimeout(openTimer); timers.clearInterval(pingTimer);
    retryTimer = openTimer = pingTimer = null;
  }

  // ---------- receiving ----------
  function receive(text) {
    traffic.received++; traffic.bytesIn += text.length;
    let m;
    try { m = JSON.parse(text); } catch { return; }
    switch (m.t) {
      case 'welcome': return welcomed(m);
      case 'full': fullCapacity = m.capacity ?? fullCapacity; return;
      case 'pong': return pong(m);
      case 'spawned': {
        const request = spawnRequests.get(m.r);
        spawnRequests.delete(m.r);
        request?.resolve(m);
        return;
      }
      case 'c': correction = Math.max(correction, m.id); lastSent = null; emit('c', m); return;
      case 'ap': if (m.n === welcome?.nid) store.save({ ap: m.ap }); emit('ap', m); return;
      case 'count': emit('count', m); return;
      case 'err': emit('err', m); return;
      case 'add': case 'rm': case 'u': emit(m.t, m); return;
      case 'nu': case 'nr': case 'said': emit(m.t, m); return;
      case 'pm': if (mapWanted) emit('pm', m); return;
      case 'who': emit('who', m); return;
      case 'say': case 'unsaid': case 'chat': emit(m.t, m); return;
    }
  }

  function welcomed(m) {
    timers.clearTimeout(openTimer);
    if (ws) ws.welcomed = true;
    welcome = m;
    joined = true; tries = 0; droppedAt = 0; correction = 0; lastSent = null; seq = 0;
    fullCapacity = m.capacity;
    // The server's word is final: its credential, the name as cleaned, and the appearance it settled on
    store.save({ token: m.token, name: m.name, ap: m.ap });
    rtts = []; bestRtt = Infinity;
    lastPong = now();
    ping();
    pingTimer = timers.setInterval(heartbeat, (m.cfg?.heartbeat ?? settings.heartbeat) * 1000);
    setStatus('online', '');
    if (mapWanted) send({ t: 'map', on: 1 });
    emit('welcome', m);
    if (onJoined) { onJoined.resolve(m); onJoined = null; }
  }

  // ---------- heartbeat and the server's clock ----------
  function ping() { send({ t: 'ping', c: now() }); }
  function heartbeat() {
    // Three heartbeats without an answer: the connection is dead even if the browser has not noticed
    if (now() - lastPong > (welcome?.cfg?.heartbeat ?? settings.heartbeat) * 3000 && ws) { const socket = ws; socket.close(); lost(socket, 0); return; }
    ping();
  }
  function pong(m) {
    lastPong = now();
    const rtt = lastPong - m.c;
    if (!(rtt >= 0)) return;
    rtts.push({ rtt, offset: m.s - (m.c + rtt / 2) });
    if (rtts.length > 8) rtts.shift();
    const best = rtts.reduce((a, b) => (b.rtt < a.rtt ? b : a));
    bestRtt = best.rtt; offset = best.offset;
  }

  return {
    on(event, fn) { if (!listeners.has(event)) listeners.set(event, []); listeners.get(event).push(fn); return () => listeners.set(event, listeners.get(event).filter((f) => f !== fn)); },
    // Join the campus as `displayName`. -> a promise of the welcome; rejects with .code 'full', 'unreachable', 'replaced', 'outdated', 'kicked'
    join(displayName) {
      name = displayName ?? store.name ?? '';
      wanted = true; joined = false;
      const promise = new Promise((resolve, reject) => { onJoined = { resolve, reject }; });
      connect();
      return promise;
    },
    // After giving up (or a full campus): try again now
    retry() {
      if (!wanted && status !== 'replaced' && status !== 'disconnected' && status !== 'full') return;
      wanted = true; tries = 0; droppedAt = 0;
      if (!joined) { const promise = new Promise((resolve, reject) => { onJoined = { resolve, reject }; }); connect(); return promise; }
      connect();
      return null;
    },
    // Leave on purpose (the page is closing, or playing offline)
    leave() { wanted = false; send({ t: 'bye' }); const socket = ws; ws = null; clearTimers(); socket?.close(1000); joined = false; setStatus('idle'); },
    // Ask to be put down at (x, z). -> a promise of { ok, x, y, z, h } or { ok: false, why, msg }
    requestSpawn(x, z, h = null) {
      const r = nextRequest++;
      return new Promise((resolve, reject) => {
        spawnRequests.set(r, { resolve, reject }); // before sending: the answer may come back at once
        if (!send({ t: 'spawn', r, x, z, ...(h === null ? {} : { h }) })) { spawnRequests.delete(r); reject(new Error('disconnected')); }
      });
    },
    // This player's state, called every frame; sent at most sendRate times a second, and only when it changed.
    // state: { x, y, z, h, m, g, vy, l, sc } (sc: [x, y, z, h], or null for no scooter)
    sendState(state) {
      if (status !== 'online' || !state) return false;
      const t = now(), every = 1000 / (welcome?.cfg?.sendRate ?? settings.sendRate);
      if (t - lastSentAt < every) return false;
      const scooter = state.sc ? state.sc.map((v) => Math.round(v * 100) / 100) : 0;
      const message = { t: 'st', q: ++seq, x: round(state.x), y: round(state.y), z: round(state.z), h: Math.round(state.h * 1000) / 1000, m: state.m, g: state.g ? 1 : 0, vy: round(state.vy), l: Math.round(state.l * 1000) / 1000, ack: correction };
      const scooterChanged = !lastSent || JSON.stringify(scooter) !== JSON.stringify(lastSent.sc);
      if (lastSent && !scooterChanged && ['x', 'y', 'z', 'h', 'm', 'g', 'l'].every((key) => lastSent[key] === message[key])) { seq--; return false; }
      if (scooterChanged) message.sc = scooter;
      send(message);
      lastSent = { ...message, sc: scooter }; lastSentAt = t;
      return true;
    },
    newAppearance() { return send({ t: 'newap' }); },
    // The starting map opened (true) or closed (false): while open, pm events say where everyone on campus is.
    // Kept over reconnects; nothing is sent until joined
    watchMap(on) {
      on = !!on;
      if (on === mapWanted) return;
      mapWanted = on;
      if (status === 'online') send({ t: 'map', on: on ? 1 : 0 });
    },
    // Ask campus student n where they are going (the answer comes back as a said event). -> false if not connected
    askStudent(n) { return send({ t: 'ask', s: n }); },
    // The building the player is in, or null (the server then tells who goes in there: who events)
    indoors(b) { return status === 'online' && send({ t: 'in', b }); },
    // A chat message, by its id (chat-messages.js); the answer is a say event (sent) or unsaid (not, and why). -> false if not connected
    say(id) { return status === 'online' && send({ t: 'say', x: id }); },
    // Stop (or start again) hearing anything of these players (pids, at most 100)
    block(pids, on) { return status === 'online' && send({ t: 'block', w: pids, on: on ? 1 : 0 }); },
    // For checks: the connection breaks as a network failure would (the client then reconnects by itself)
    simulateDrop() { if (ws) ws.close(4999, 'simulated drop'); },
    // Server time now, in milliseconds (the clock of the welcome and of every update), or null before the first pong
    serverNow() { return offset === null ? null : now() + offset; },
    get status() { return status; },
    get detail() { return detail; },
    get welcome() { return welcome; },
    get nid() { return welcome?.nid ?? null; },
    get rtt() { return bestRtt; },
    get correction() { return correction; },
    get traffic() { return traffic; },
  };
}
const round = (v) => Math.round(v * 100) / 100;
