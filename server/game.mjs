// The one public campus: every connected player, kept by the server. It
// owns who is connected (and as which guest), each player's canonical
// appearance, the shared campus clock, and the accepted state of each player
// and their scooter. Browsers move their own player and report it; this
// checks the reports (movement.mjs) and passes accepted movement on to the
// players in range (interest.mjs).
//
// No sockets and no timers here: index.mjs hands each connection in as
// { send(text, droppable), close(code, reason) } and calls broadcast() and
// sweep() on timers, so the checks can drive a whole campus with stand-ins.
//
// Identity and reconnecting:
//   * A guest is proven by the reconnect credential (token) the server issued
//     (identity.mjs); a guest id on its own proves nothing.
//   * One player per guest. A second connection with the same credential
//     (a reload, or a new connection after a drop) takes over the player: the
//     older connection is closed with CLOSE.replaced, and there is never a
//     duplicate. A reload comes back at the starting map (no resume); a
//     reconnect from the same page sends `resume` and carries on.
//   * A player who disconnects is removed from everyone's view at once. Their
//     place, scooter, number and look are kept for reconnectGrace seconds, so
//     reconnecting restores the same player (and nobody else can take the look).
//
// Counting players: visitors (visitors.mjs) counts each browser once, when it is
// first put down on campus. Every log line about a player ends with the totals.
import { PROTOCOL_VERSION, MODE, CLOSE, parseClientMessage, encodeEntry, encodeScooter, cleanName, isDroneMode } from '../src/net/protocol.js';
import { assignPlayerAppearance, freshAppearance } from '../src/net/player-appearance.js';
import { chooseInterest, createGrid, due } from './interest.mjs';
import { createMoveGuard } from './movement.mjs';
import { createIdentity, randomSeed } from './identity.mjs';
import { createVisitors } from './visitors.mjs';
import { createChat } from './chat.mjs';
import { hasSlur } from './name-filter.mjs';
import { NET } from '../src/net/settings.js';
import { BOUNDS } from '../src/projection.js';
import { indoorsAt } from '../src/interiors/doorways.js';

// The mode a correction puts a player in: a drone taking off or landing is flying, a person growing back is walking
const settledMode = (m) => (m === MODE.droneUp || m === MODE.droneDown ? MODE.drone : m === MODE.droneVanish ? MODE.walk : m);
const PERSONAL_SPACE = 0.7; // meters: nobody is put down closer than this to another player
const SAFE_SPOT = { x: 20, z: 8 }; // open ground on Trousdale Parkway (config.START): the last resort for a resume

// config: from config.mjs. findSpawn(x, z, { people, from }): the game's spawn finder (spawn.js) over the real
// campus, or null to check the map's edge only. now(): seconds, steady; wallNow(): milliseconds (sent to browsers).
export function createGame({ config, findSpawn = null, now = () => performance.now() / 1000, wallNow = () => Date.now(), log = () => {}, newSeed = randomSeed, identity = createIdentity(config.secret), visitors = createVisitors() }) {
  const guard = createMoveGuard(config.movement);
  const players = new Map(); // nid -> player (introduced)
  const byGuest = new Map(); // guest -> player
  const sessions = new Map(); // guest -> what is kept of a player who disconnected, for reconnectGrace seconds
  const signatures = new Map(); // visible look -> guest wearing it (connected, or within the grace)
  const links = new Set(); // every open connection
  const grid = createGrid(config.interest.cell);
  const startedAt = wallNow();
  const campusStart = config.clock.startHour * 3600;
  let nextNid = 1, tick = 0, lastCount = -1, lastCountAt = -Infinity;
  let students = null, lastStep = null; // the campus students (students.mjs), once loaded: setStudents
  const stats = { joins: 0, leaves: 0, full: 0, replaced: 0, kicked: 0, stale: 0, corrections: 0, refused: 0, forbidden: 0, msgsIn: 0, msgsOut: 0, bytesIn: 0, bytesOut: 0, dropped: 0, tickMs: [], spawns: 0 };

  const campusAt = (ms) => campusStart + ((ms - startedAt) / 1000) * config.clock.rate;
  const clock = () => { const at = wallNow(); return { campus: campusAt(at), at, rate: config.clock.rate }; };

  // On every log line about a player, so the end of the log always has the count
  const totals = () => `${players.size} online, ${visitors.count} unique ever`;
  // A player has been put down on campus: counted, unless this browser has been before
  function playing(player) {
    const what = !player.visitor ? 'not counted (no browser id)' : visitors.saw(player.visitor) ? 'new' : 'been here before';
    log(`p${player.nid} is playing, ${what} (${totals()})`);
  }

  // ---------- sending ----------
  function send(link, message, droppable = false) {
    if (link.closed) return;
    const text = typeof message === 'string' ? message : JSON.stringify(message); // a string: already JSON (broadcast builds its own)
    stats.msgsOut++; stats.bytesOut += text.length;
    if (link.conn.send(text, droppable) === false) stats.dropped++;
  }
  function close(link, code, reason) {
    if (link.closed) return;
    link.closed = true;
    link.conn.close(code, reason);
    finish(link);
  }

  const chat = createChat({
    settings: config.chat, dir: config.dataDir, now, wallNow, log,
    send: (player, message) => { if (player.link) send(player.link, message); }, players: () => players.values(),
  });

  // ---------- refusing ----------
  // A refused message counts against the connection; too many in a while and it is closed
  function strike(link, code, msg) {
    stats.refused++;
    const at = now();
    link.strikes.push({ at, code });
    while (link.strikes.length && link.strikes[0].at < at - config.limits.strikeWindow) link.strikes.shift();
    if (msg !== null) send(link, { t: 'err', code, msg: msg ?? code });
    if (link.strikes.length > config.limits.maxStrikes) {
      stats.kicked++;
      // Every reason in the window, not only the last: a kick is often a mix
      const tally = new Map();
      for (const s of link.strikes) tally.set(s.code, (tally.get(s.code) ?? 0) + 1);
      const reasons = [...tally].sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} x${n}`).join(', ');
      log(`${link.player ? `p${link.player.nid}` : 'a connection'} kicked, too many refused messages: last ${code}; ${reasons} (${totals()})`);
      send(link, { t: 'err', code: 'kicked', msg: 'Disconnected after too many refused messages.' });
      close(link, CLOSE.kicked, 'kicked');
    }
  }

  // ---------- connections ----------
  // conn: { send(text, droppable) -> false if not sent, close(code, reason), ip? }. -> what to call on its events
  function open(conn) {
    const at = now();
    const link = { conn, player: null, openedAt: at, heard: at, tokens: config.limits.burst, tokensAt: at, strikes: [], closed: false };
    links.add(link);
    return { message: (text) => receive(link, text), closed: () => { link.closed = true; finish(link); } };
  }

  function receive(link, text) {
    if (link.closed) return;
    const at = now();
    stats.msgsIn++; stats.bytesIn += typeof text === 'string' ? text.length : 0;
    link.heard = at;
    // Rate limit: a bucket of `burst` messages refilled at `rate` a second
    link.tokens = Math.min(config.limits.burst, link.tokens + (at - link.tokensAt) * config.limits.rate);
    link.tokensAt = at;
    if (link.tokens < 1) { strike(link, 'rate', null); return; }
    link.tokens -= 1;
    const parsed = parseClientMessage(text, config.limits.maxMessageBytes);
    if (!parsed.ok) {
      if (parsed.error === 'too-big') { close(link, CLOSE.tooBig, 'message too big'); return; }
      strike(link, parsed.error);
      return;
    }
    const msg = parsed.msg, player = link.player;
    if (!player) {
      if (msg.t !== 'hello') { strike(link, 'hello-first', 'Introduce yourself first (hello).'); return; }
      hello(link, msg);
      return;
    }
    // Nobody may act for another player: a message naming any player but the sender is refused
    if (msg.claims !== undefined && msg.claims !== player.nid) { stats.forbidden++; strike(link, 'forbidden', 'You can only change your own player.'); return; }
    switch (msg.t) {
      case 'st': return state(player, msg);
      case 'spawn': return spawn(player, msg);
      case 'newap': return newAppearance(player);
      case 'ask': return askStudent(player, msg);
      case 'map': return watchMap(player, msg.on);
      case 'in': player.indoors = msg.b; player.heardIn = 0; return tellWentIn(player);
      case 'say': return chat.say(player, msg.x);
      case 'block': return block(player, msg.w, msg.on);
      case 'ping': return send(link, { t: 'pong', c: msg.c, s: wallNow() });
      case 'bye': close(link, 1000, 'bye'); return;
      case 'hello': strike(link, 'invalid', 'Already introduced.'); return;
    }
  }

  // A connection has ended (closed by either side)
  function finish(link) {
    if (!links.delete(link)) return;
    const player = link.player;
    link.player = null;
    if (player && player.link === link) leave(player);
  }

  // ---------- joining ----------
  function hello(link, msg) {
    if (msg.v !== PROTOCOL_VERSION) {
      send(link, { t: 'err', code: 'protocol', msg: 'This page is out of date. Reload it to join the campus.' });
      close(link, CLOSE.protocol, 'protocol');
      return;
    }
    let guest = identity.verify(msg.token), token = guest ? msg.token : null;
    const existing = guest ? byGuest.get(guest) : null;
    if (!existing && players.size >= config.capacity) {
      stats.full++;
      send(link, { t: 'full', capacity: config.capacity, online: players.size });
      close(link, CLOSE.full, 'full');
      return;
    }
    if (!guest) ({ guest, token } = identity.issue());
    const session = existing ? null : sessions.get(guest);
    const at = now();

    let player;
    if (existing) {
      // The same guest again (a reload, or a reconnect before the old connection was noticed gone): one player, the newest connection
      stats.replaced++;
      const old = existing.link;
      old.player = null;
      send(old, { t: 'err', code: 'replaced', msg: 'You joined the campus from another tab or window.' });
      close(old, CLOSE.replaced, 'replaced');
      player = existing;
      if (!msg.resume && player.spawned) despawn(player); // a reload: back to the starting map
    } else {
      // Appearance: the one kept for a reconnect, else the browser's saved one if this server could have made it and
      // nobody connected looks the same, else a new one
      let assigned;
      if (session) assigned = { ap: session.ap, signature: session.signature, why: 'kept' };
      else assigned = assignPlayerAppearance(msg.ap, { taken: (sig) => signatures.has(sig) && signatures.get(sig) !== guest, newSeed });
      signatures.set(assigned.signature, guest);
      player = {
        nid: session?.nid ?? nextNid++, guest, pid: identity.publicId(guest), link: null,
        blocked: new Set(), // pids of the players this one has blocked (their browser keeps the list and sends it after joining)
        name: null, ap: assigned.ap, signature: assigned.signature, rev: session?.rev ?? 1, why: assigned.why,
        spawned: false, state: null, seq: 0, stateAt: at, memory: null,
        scooter: null, kseq: 0, scooterAt: at,
        correction: 0, correctedAt: 0, lastQ: -1, lastAp: -Infinity, lastSpawn: -Infinity, lastAsk: -Infinity, students: new Map(), indoors: null, heardIn: 0,
        view: new Map(), // nid -> { seq, kseq }: what this player's browser last got about each player in range
        known: new Map(), // nid -> appearance revision this browser has been sent
      };
      if (session) { player.spawned = session.spawned; player.state = session.state; player.memory = session.memory; player.scooter = session.scooter; player.kseq = 1; }
      sessions.delete(guest);
      players.set(player.nid, player);
      byGuest.set(guest, player);
      stats.joins++;
    }
    player.link = link;
    link.player = player;
    player.visitor = visitors.hash(msg.id); // never the id itself
    log(`p${player.nid} ${existing ? 'rejoined' : session ? 'reconnected' : 'joined'} (${totals()})`);
    player.watching = false; player.mapSent = null; // a new connection asks again for the starting map's players (map)
    player.indoors = null; // (a browser indoors says so again)
    player.students.clear(); // a new connection knows no students yet: everyone near is sent afresh
    player.blocked.clear(); // (sent again by the browser)
    const asked = cleanName(msg.name, config.limits.nameLength), badName = !!asked && (hasSlur(asked) || hasSlur(msg.name.slice(0, 200))); // (as asked too: cleaning drops signs that may stand for letters)
    if (badName) { log(`p${player.nid} asked for a name that is not allowed`); player.name = null; }
    player.name = (badName ? null : asked) ?? player.name ?? `Guest ${String(1000 + (player.nid * 7919) % 9000)}`;
    player.lastQ = -1;

    // Carrying on mid-play (a reconnect): from where the browser says, if believable from where the server last had them
    let correction = null;
    if (msg.resume) correction = resume(player, msg.resume, at);
    else if (!existing && player.spawned) despawn(player); // reconnecting without a place: back to the starting map
    const why = player.why; player.why = 'kept';
    send(link, {
      t: 'welcome', v: PROTOCOL_VERSION, nid: player.nid, token, name: player.name, ap: player.ap, rev: player.rev, why,
      clock: clock(), capacity: config.capacity, online: players.size, resumed: player.spawned,
      ...(player.spawned ? { state: player.state, sc: player.scooter } : {}),
      cfg: { sendRate: config.sendRate ?? 15, heartbeat: config.heartbeat, tickRate: config.tickRate },
      chat: chat.state, ...(chat.keeps ? { chatKept: true } : {}), ...(badName ? { badName } : {}),
      npc: students ? students.count : 0, // the server runs the campus students: the browser only draws them
    });
    if (correction) correct(player, correction);
  }

  // Someone else is standing at (x, z)
  const someoneAt = (x, z, except) => {
    let found = false;
    grid.near(x, z, PERSONAL_SPACE, (nid) => {
      const p = players.get(nid);
      if (!found && p && p !== except && p.spawned && Math.hypot(p.state.x - x, p.state.z - z) < PERSONAL_SPACE) found = true;
    });
    return found;
  };
  // The spawn finder over the real campus, or (without it) the map's edge and other players only
  function findSpot(x, z, player, from = Infinity) {
    const people = (px, pz) => someoneAt(px, pz, player);
    if (findSpawn) return findSpawn(x, z, { people, from });
    if (x < BOUNDS.minX + 3 || x > BOUNDS.maxX - 3 || z < BOUNDS.minZ + 3 || z > BOUNDS.maxZ - 3) return { ok: false, why: 'outside', message: 'That is outside the playable area.' };
    if (people(x, z)) return { ok: false, why: 'people', message: 'Someone is standing there. Choose a spot beside them.' };
    return { ok: true, x, y: 0, z };
  }

  // A reconnecting player's own account of where they are. -> a reason when any of it was not believed (then
  // corrected: the browser is told the whole state the server kept, scooter included), or null
  function resume(player, next, at) {
    const reported = { x: next.x, y: next.y, z: next.z, h: next.h, m: next.m, g: next.g, vy: next.vy, l: next.l };
    if (player.spawned && player.memory) {
      const memory = { ...player.memory };
      if (!guard.check(memory, reported, player.scooter, at)) { place(player, reported, memory); return takeScooter(player, next.sc, at) ? null : 'resume'; }
      place(player, player.state, guard.start(player.state, at)); // stay where the server had them
      return 'resume';
    }
    // The server has no record (it restarted): check the place like a spawn
    let why;
    if (isDroneMode(reported.m) && guard.inside(reported)) {
      place(player, { ...reported, m: MODE.drone }, null);
      why = reported.m === MODE.drone ? null : 'resume';
    } else {
      let spot = findSpot(reported.x, reported.z, player, reported.y + 0.5);
      // Inside a building one can go into: their place is a room, not the solid block the campus map has there
      const off = !spot.ok || Math.hypot(spot.x - reported.x, spot.z - reported.z) > 0.5 || Math.abs(spot.y - reported.y) > 0.6;
      if (off && reported.m === MODE.walk && guard.inside(reported) && indoorsAt(reported.x, reported.z)) spot = { ok: true, x: reported.x, y: reported.y, z: reported.z };
      if (!spot.ok) spot = findSpot(SAFE_SPOT.x, SAFE_SPOT.z, player);
      if (!spot.ok) spot = { x: SAFE_SPOT.x, y: 0, z: SAFE_SPOT.z };
      const moved = Math.hypot(spot.x - reported.x, spot.z - reported.z) > 0.5 || Math.abs(spot.y - reported.y) > 0.6;
      place(player, { x: spot.x, y: spot.y, z: spot.z, h: reported.h, m: MODE.walk, g: true, vy: 0, l: 0 }, null);
      why = moved || reported.m !== MODE.walk ? 'resume' : null;
    }
    // Their scooter: with no record there is nothing to check it against but the map (as for a drone's place),
    // so it is kept where the browser has it. Without this the browser's next report of it reads as a new
    // scooter far from its owner, refused again and again.
    if (next.sc !== undefined) {
      const sc = next.sc && guard.inside(next.sc) ? next.sc : null;
      setScooter(player, sc, at);
      if (next.sc && !sc) why = 'resume';
    }
    playing(player);
    return why;
  }
  // The scooter a reconnecting browser reports. -> false when it was not believed (the caller corrects)
  function takeScooter(player, sc, at) {
    if (sc === undefined) return true;
    if (guard.checkScooter(player.scooter, sc, player.state, at - player.scooterAt)) return false;
    setScooter(player, sc, at);
    return true;
  }

  // ---------- leaving ----------
  // Out of everyone's view now; kept as a session for a reconnect
  function leave(player) {
    students?.release(player.nid);
    players.delete(player.nid);
    byGuest.delete(player.guest);
    grid.remove(player.nid);
    announceGone(player.nid);
    sessions.set(player.guest, { nid: player.nid, name: player.name, ap: player.ap, signature: player.signature, rev: player.rev, spawned: player.spawned, state: player.state, memory: player.memory, scooter: player.scooter, leftAt: now() });
    stats.leaves++;
    log(`p${player.nid} left (${totals()})`);
  }
  // Every browser that was ever told about this player forgets them (figure, scooter, drone, name tag)
  function announceGone(nid) {
    for (const viewer of players.values()) {
      if (!viewer.known.has(nid) && !viewer.view.has(nid)) continue;
      viewer.view.delete(nid);
      viewer.known.delete(nid);
      send(viewer.link, { t: 'rm', n: [nid], why: 'left' });
    }
  }
  // Back to the starting map (a reload): out of the world, scooter gone
  function despawn(player) {
    students?.release(player.nid);
    player.indoors = null;
    player.students.clear(); // the browser is back at the starting map: students are sent afresh when it is put down
    player.spawned = false; player.state = null; player.memory = null; player.scooter = null; player.kseq++;
    grid.remove(player.nid);
    announceGone(player.nid); // browsers forget their figure, so they must be sent the look again later
    player.view.clear();
  }

  // ---------- playing ----------
  function place(player, state, memory) {
    player.state = { x: state.x, y: state.y, z: state.z, h: state.h, m: state.m, g: state.g, vy: state.vy ?? 0, l: state.l ?? 0 };
    player.memory = memory ?? guard.start(player.state, now());
    player.spawned = true;
    player.watching = false; // off the starting map: everyone near is sent as a figure from now on
    player.seq++; player.stateAt = now();
    grid.set(player.nid, player.state.x, player.state.z);
  }

  function spawn(player, msg) {
    const at = now();
    if (player.spawned) { send(player.link, { t: 'spawned', r: msg.r, ok: false, why: 'already', msg: 'You are already on campus.' }); return; }
    if (at - player.lastSpawn < config.limits.spawnCooldown) { strike(player.link, 'rate', null); send(player.link, { t: 'spawned', r: msg.r, ok: false, why: 'busy', msg: 'One moment, then choose again.' }); return; }
    player.lastSpawn = at;
    const spot = findSpot(msg.x, msg.z, player);
    if (!spot.ok) { send(player.link, { t: 'spawned', r: msg.r, ok: false, why: spot.why, msg: spot.message ?? 'There is no room to stand there.' }); return; }
    place(player, { x: spot.x, y: spot.y, z: spot.z, h: msg.h ?? 0, m: MODE.walk, g: true, vy: 0, l: 0 }, null);
    player.scooter = null; player.kseq++;
    stats.spawns++;
    send(player.link, { t: 'spawned', r: msg.r, ok: true, x: spot.x, y: spot.y, z: spot.z, h: player.state.h });
    playing(player);
  }

  function state(player, msg) {
    if (!player.spawned) return; // still choosing where to begin
    if (msg.ack < player.correction) { // sent before the browser had applied the latest correction
      if (now() - player.correctedAt > 2) strike(player.link, 'unacknowledged', null); // a browser that ignores corrections
      return;
    }
    if (msg.q <= player.lastQ) return; // old news
    player.lastQ = msg.q;
    const at = now(), next = msg.state;
    const why = guard.check(player.memory, next, player.scooter, at);
    if (why) { correct(player, why); strike(player.link, `move-${why}`, null); return; }
    const s = player.state;
    if (s.x !== next.x || s.y !== next.y || s.z !== next.z || s.h !== next.h || s.m !== next.m || s.g !== next.g || s.l !== next.l) {
      s.x = next.x; s.y = next.y; s.z = next.z; s.h = next.h; s.m = next.m; s.g = next.g; s.vy = next.vy; s.l = next.l;
      player.seq++; player.stateAt = at;
      grid.set(player.nid, s.x, s.z);
    }
    if (next.sc !== undefined) {
      const bad = guard.checkScooter(player.scooter, next.sc, s, at - player.scooterAt);
      if (bad) { correct(player, bad); strike(player.link, `move-${bad}`, null); return; }
      setScooter(player, next.sc, at);
    } else if (s.m === MODE.ride && player.scooter) setScooter(player, { x: s.x, y: s.y, z: s.z, h: s.h }, at); // it goes where its rider goes
  }
  function setScooter(player, sc, at) {
    const old = player.scooter;
    if (!sc && !old) return;
    if (sc && old && sc.x === old.x && sc.y === old.y && sc.z === old.z && sc.h === old.h) return;
    player.scooter = sc ? { x: sc.x, y: sc.y, z: sc.z, h: sc.h } : null;
    player.kseq++; player.scooterAt = at;
  }

  // The browser's movement was refused: it is told where the server has it, and carries on from there.
  // A correction is a state the browser takes at once, so its next report (the same state) is believed:
  // a take-off or landing is told as flying, and growing back after a landing as walking, because the
  // browser cannot jump into the middle of those changes (and would report the modes around them).
  function correct(player, why) {
    stats.corrections++;
    player.correction++; player.correctedAt = now();
    const s = player.state, m = player.memory;
    if (m) {
      m.m = settledMode(m.m);
      s.x = m.x; s.y = m.y; s.z = m.z; s.m = m.m; // the last believed place
      player.seq++; player.stateAt = now();
      grid.set(player.nid, s.x, s.z);
    }
    send(player.link, { t: 'c', id: player.correction, x: s.x, y: s.y, z: s.z, h: s.h, m: s.m, sc: player.scooter ? [player.scooter.x, player.scooter.y, player.scooter.z, player.scooter.h] : 0, why });
  }

  // Asking a campus student where they are going (s: the student's number). Answered by the server's student,
  // who stops and turns for everyone. Once a second at most.
  // ---------- the starting map's players ----------
  // Everyone put down on campus, as dots: [[nid, x, z]] in whole meters, as one JSON text. Those still choosing,
  // disconnected (kept for a reconnect), or campus students are not players here; a watcher is never put down, so
  // it is never in its own list
  function mapText(blocked = null) {
    const list = [];
    for (const p of players.values()) if (p.spawned && p.state && !blocked?.has(p.pid)) list.push(`[${p.nid},${Math.round(p.state.x)},${Math.round(p.state.z)}]`);
    return `{"t":"pm","p":[${list.join(',')}]}`;
  }
  // A browser opening (on) or closing its starting map: the players at once, then from sweep() while they change
  function watchMap(player, on) {
    player.watching = on && !player.spawned;
    player.mapSent = null;
    if (player.watching) { player.mapSent = mapText(player.blocked); send(player.link, player.mapSent); } // the first never skipped
  }
  function sendMapPlayers() {
    let text = null;
    for (const p of players.values()) {
      if (!p.watching) continue;
      if (p.blocked.size) { const own = mapText(p.blocked); if (own !== p.mapSent) { p.mapSent = own; send(p.link, own, true); } continue; }
      text ??= mapText(); // made once a second, and only while someone is choosing where to begin
      if (text !== p.mapSent) { p.mapSent = text; send(p.link, text, true); }
    }
  }

  // The students who went into the building a player is in, so that everyone in it sees the same ones arrive
  function tellWentIn(player) {
    if (!students?.wentIn || !player.indoors) return;
    const { list, last } = students.wentIn(player.indoors, player.heardIn);
    player.heardIn = last;
    if (list.length) send(player.link, { t: 'who', b: player.indoors, p: list });
  }

  function askStudent(player, msg) {
    const at = now();
    if (!students || !player.spawned || isDroneMode(player.state.m)) { send(player.link, { t: 'said', s: msg.s, ok: false, why: 'unavailable' }); return; }
    if (at - player.lastAsk < (config.studentsAskEvery ?? 1)) { send(player.link, { t: 'said', s: msg.s, ok: false, why: 'busy' }); return; }
    player.lastAsk = at;
    const answer = students.ask({ id: player.nid, x: player.state.x, y: player.state.y, z: player.state.z }, msg.s);
    send(player.link, answer.ok ? { t: 'said', s: msg.s, ok: true, text: answer.text, kind: answer.kind } : { t: 'said', s: msg.s, ok: false, why: answer.why });
  }

  // Players this one does not want to see: from now on their browser is told nothing of them (broadcast, chat and the
  // starting map leave them out), so they disappear. The blocked players are not told.
  function block(player, pids, on) {
    for (const pid of pids) { if (!on) player.blocked.delete(pid); else if (pid !== player.pid && player.blocked.size < NET.blocks) player.blocked.add(pid); }
    player.chosen = null; // who they see is worked out again at the next broadcast
    if (player.watching) watchMap(player, true);
  }

  function newAppearance(player) {
    const at = now();
    if (at - player.lastAp < config.limits.appearanceCooldown) { send(player.link, { t: 'err', code: 'busy', msg: 'Wait a moment before changing your appearance again.' }); return; }
    player.lastAp = at;
    const fresh = freshAppearance({ taken: (sig) => signatures.has(sig), newSeed, avoid: player.signature });
    if (signatures.get(player.signature) === player.guest) signatures.delete(player.signature);
    signatures.set(fresh.signature, player.guest);
    player.ap = fresh.ap; player.signature = fresh.signature; player.rev++;
    send(player.link, { t: 'ap', n: player.nid, ap: player.ap, rev: player.rev, why: 'new' });
    // Everyone who can see them now sees the change; everyone else gets it when they next come into range
    for (const viewer of players.values()) {
      if (!viewer.view.has(player.nid)) continue;
      viewer.known.set(player.nid, player.rev);
      send(viewer.link, { t: 'ap', n: player.nid, ap: player.ap, rev: player.rev, why: 'changed' });
    }
  }

  // ---------- each broadcast ----------
  // Tells each browser about the players in its range: who came into range (with their look, once per
  // revision), who left it, and the movement of those due an update that has changed since last sent
  function broadcast() {
    const started = performance.now();
    tick++;
    const at = now(), ts = wallNow(), settings = config.interest, reach = settings.far + settings.leaveMargin;
    const others = [];
    // Each player's movement and scooter entries, as JSON, made once a tick however many see them (a crowd of 100:
    // once instead of 99 times)
    const entryTexts = new Map(), scooterTexts = new Map();
    const entryText = (nid, p) => { let text = entryTexts.get(nid); if (text === undefined) entryTexts.set(nid, text = JSON.stringify(encodeEntry(nid, p.state, (at - p.stateAt) * 1000))); return text; };
    const scooterText = (nid, p) => { let text = scooterTexts.get(nid); if (text === undefined) scooterTexts.set(nid, text = JSON.stringify(encodeScooter(nid, p.scooter))); return text; };
    const reselect = Math.max(1, settings.reselect ?? 1);
    // The campus students move on, for everyone on campus (on foot or riding: a drone overhead is no one to walk round)
    if (students) {
      const walkers = [];
      for (const p of players.values()) if (p.spawned && !isDroneMode(p.state.m) && p.state.m !== MODE.droneVanish) walkers.push({ id: p.nid, x: p.state.x, y: p.state.y, z: p.state.z });
      const dt = lastStep === null ? 1 / config.tickRate : Math.min(0.25, at - lastStep);
      lastStep = at;
      students.step(dt, walkers);
    }
    for (const viewer of players.values()) {
      if (!viewer.spawned) { viewer.chosen = null; continue; }
      // Who this browser hears about, worked out again every few broadcasts (spread over them by player
      // number; at once for someone just put down). In between, the same set at the bands' rates.
      if (!viewer.chosen || (tick + viewer.nid) % reselect === 0) {
        others.length = 0;
        grid.near(viewer.state.x, viewer.state.z, reach, (nid) => {
          if (nid === viewer.nid) return;
          const p = players.get(nid);
          if (p?.spawned && !viewer.blocked.has(p.pid)) others.push({ key: nid, x: p.state.x, z: p.state.z });
        });
        viewer.chosen = chooseInterest(viewer.state, others, (key) => viewer.view.has(key), settings);
        let gone = null;
        for (const nid of viewer.view.keys()) if (!viewer.chosen.has(nid)) { (gone ??= []).push(nid); viewer.view.delete(nid); }
        if (gone) send(viewer.link, { t: 'rm', n: gone, why: 'range' });
      }
      const chosen = viewer.chosen;
      let added = null, moved = null, scooters = null;
      for (const [nid, band] of chosen) {
        const p = players.get(nid);
        if (!p?.spawned) continue; // left or back at the starting map since the set was worked out (already removed)
        const seen = viewer.view.get(nid);
        if (!seen) {
          const known = viewer.known.get(nid) === p.rev;
          (added ??= []).push({ n: nid, p: p.pid, name: p.name, rev: p.rev, ...(known ? {} : { ap: p.ap }), s: encodeEntry(nid, p.state, (at - p.stateAt) * 1000), k: encodeScooter(nid, p.scooter) });
          viewer.known.set(nid, p.rev);
          viewer.view.set(nid, { seq: p.seq, kseq: p.kseq });
          continue;
        }
        if (!due(tick, nid, band, settings.every)) continue;
        if (seen.seq !== p.seq) { (moved ??= []).push(entryText(nid, p)); seen.seq = p.seq; }
        if (seen.kseq !== p.kseq) { (scooters ??= []).push(scooterText(nid, p)); seen.kseq = p.kseq; }
      }
      if (added) send(viewer.link, { t: 'add', p: added });
      // { t: 'u', ts, p: [entries], k?: [scooters] }, put together from the entries' JSON
      if (moved || scooters) send(viewer.link, `{"t":"u","ts":${ts},"p":[${moved ? moved.join(',') : ''}]${scooters ? `,"k":[${scooters.join(',')}]` : ''}}`, true);
      // The campus students near this player: who left its range, and who is new or changed
      if (students) {
        const near = students.forViewer(viewer.students, viewer.state.x, viewer.state.z, isDroneMode(viewer.state.m), tick);
        if (near.removed.length) send(viewer.link, { t: 'nr', s: near.removed });
        // Only movement may be skipped for a slow browser: a student it has not been told about yet is never dropped
        if (viewer.indoors) tellWentIn(viewer);
        if (near.updates.length) send(viewer.link, `{"t":"nu","ts":${ts},"p":[${near.updates.join(',')}]}`, near.added === 0);
      }
    }
    stats.tickMs.push(performance.now() - started);
    if (stats.tickMs.length > 600) stats.tickMs.splice(0, stats.tickMs.length - 600);
  }

  // ---------- once a second ----------
  // Connections that never introduced themselves or went quiet are closed; old sessions are forgotten;
  // everyone hears how many are on campus when that changes; the starting maps open see where everyone is
  function sweep() {
    const at = now();
    for (const link of [...links]) {
      if (!link.player && at - link.openedAt > config.helloTimeout) close(link, CLOSE.hello, 'no hello');
      else if (link.player && at - link.heard > config.stale) {
        stats.stale++;
        log(`p${link.player.nid} went quiet, no message for ${Math.round(at - link.heard)} s (${totals()})`);
        close(link, CLOSE.stale, 'stale');
      }
    }
    for (const [guest, session] of sessions) {
      if (at - session.leftAt <= config.reconnectGrace) continue;
      sessions.delete(guest);
      if (signatures.get(session.signature) === guest) signatures.delete(session.signature);
    }
    if (players.size !== lastCount && at - lastCountAt >= 2) {
      lastCount = players.size; lastCountAt = at;
      for (const p of players.values()) send(p.link, { t: 'count', online: players.size, capacity: config.capacity }, true);
    }
    sendMapPlayers();
    chat.sweep();
  }

  function shutdown() {
    chat.flush();
    for (const link of [...links]) { send(link, { t: 'err', code: 'shutdown', msg: 'The campus server is restarting.' }); close(link, CLOSE.shutdown, 'shutdown'); }
  }

  return {
    open, broadcast, sweep, shutdown, clock,
    // The campus students, once loaded (index.mjs); without them browsers run their own
    setStudents(next) { students = next; },
    get students() { return students; },
    chat, // (the owner's switch and the saved chat: index.mjs)
    get online() { return players.size; },
    get everJoined() { return visitors.count; },
    // For the status page and the checks
    status() { return { online: players.size, capacity: config.capacity, protocol: PROTOCOL_VERSION }; },
    metrics() {
      const ticks = [...stats.tickMs].sort((a, b) => a - b);
      const pick = (q) => (ticks.length ? ticks[Math.min(ticks.length - 1, Math.floor(q * ticks.length))] : 0);
      return {
        online: players.size, spawned: [...players.values()].filter((p) => p.spawned).length, connections: links.size, sessions: sessions.size, looks: signatures.size,
        ...Object.fromEntries(Object.entries(stats).filter(([key]) => key !== 'tickMs')),
        chat: { state: chat.state, ...chat.stats },
        students: students ? students.info() : null,
        tick: { count: tick, mean: ticks.reduce((a, b) => a + b, 0) / (ticks.length || 1), p50: pick(0.5), p99: pick(0.99), max: ticks.at(-1) ?? 0 },
      };
    },
    // For the checks only
    debug: { players, sessions, signatures, links, byGuest },
  };
}
