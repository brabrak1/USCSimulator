// Multiplayer, connected to the running game. It only connects things:
//   net/client.js            the connection: joining, reconnecting, heartbeats, sending this player's state
//   net/identity.js          the guest kept in this browser (credential, name, appearance)
//   remote-avatars.js        other players, drawn
//   local-character.js       this player's own figure, in the appearance the server gave
//   chat.js                  chat bubbles and the message picker, and muting and blocking players
//   ui/net-hud.js            the connection pill, "New appearance", notices
// and the campus clock (clock.js), which follows the server's time while online.
// The campus students: while online the server runs them for everyone (so all
// players see the same students) and they are only drawn here
// (remote-students.js, through campus-students.js); offline, or once the
// connection is lost, the browser runs its own again.
//
// Nothing here changes how the player moves. main.js asks it for
// a spawn, hands it this player's state each frame, and is told when the
// server corrected that state (onCorrection).
import { createNetClient } from '../net/client.js';
import { createGuestStore } from '../net/identity.js';
import { NET } from '../net/settings.js';
import { createRemoteAvatars } from './remote-avatars.js';
import { createChat } from './chat.js';
import { createNetHud } from '../ui/net-hud.js';

// The server's address: ?server=wss://… on the page, else VITE_MULTIPLAYER_URL at build time, else this site's
// own /mp (the Vite dev server passes it on to the local multiplayer server; see vite.config.js)
export function serverUrl(query, env = {}) {
  const given = query.get('server') || env.VITE_MULTIPLAYER_URL;
  if (given) return given;
  const secure = window.location.protocol === 'https:';
  return `${secure ? 'wss' : 'ws'}://${window.location.host}${NET.path}`;
}
// The same server's status page (how many are on campus), over HTTP(S)
export const statusUrl = (url) => url.replace(/^ws(s?):/, 'http$1:').replace(/\/?$/, '/status');

// clock: the campus clock. students: the campus students (campus-students.js).
// character: createLocalCharacter(). localState(): this player's state for the network, or null while not on campus.
// onWentIn({ b, p }): students who went into building b (server/students.mjs wentIn).
// chat: { ownHead, canOpen, onOpen, onClose } (chat.js).
// onCorrection(c): put the player where the server says ({ x, y, z, h, m, sc }). blocked(from, to): a wall between.
export function createMultiplayer({ query, env, scene, camera, lighting, hud, clock, students, character, localState, onCorrection, onWentIn = () => {}, blocked, chat: chatOptions }) {
  const url = serverUrl(query, env);
  const store = createGuestStore();
  const client = createNetClient({ url, store, resume: () => localState() });
  const remotes = createRemoteAvatars({ scene, lighting, camera, root: hud.root, blocked });
  const ui = createNetHud({ hud, onRetry: () => client.retry()?.catch(() => {}), onNewAppearance: () => client.newAppearance() });
  ui.setVisible(false);
  const chat = createChat({ hud, camera, client, remotes, blocked, notify: ui.notify, buttons: ui.row, ...chatOptions });
  let welcome = null, receivedAt = 0, offsetUsed = null, joined = false;
  let indoors = null; // the building the player is in
  let mapPlayers = null; // watchPlayers(fn): the starting map's dots

  // ---------- the shared clock ----------
  // The campus time the server sent, placed on this browser's own timeline using the best estimate of the
  // difference between the server's clock and this one (refined by each heartbeat)
  function shareClock(force = false) {
    if (!welcome) return;
    const serverNow = client.serverNow();
    const offset = serverNow === null ? welcome.clock.at - receivedAt : serverNow - performance.now();
    if (!force && offsetUsed !== null && Math.abs(offset - offsetUsed) < 15) return; // within 15 ms: no need to move the clock
    offsetUsed = offset;
    clock.share({ campus: welcome.clock.campus, real: (welcome.clock.at - offset) / 1000, rate: welcome.clock.rate });
  }

  client.on('status', ({ status, detail }) => {
    ui.setStatus(status);
    if (status !== 'online') mapPlayers?.([], status); // no dots from a connection that is gone (they come back with it)
    if (status === 'replaced' || status === 'outdated') { remotes.clear(); students.useLocal(); ui.notify(detail, 8); }
    if (status === 'disconnected') students.useLocal(); // the browser's own students carry on from here
    if (status === 'disconnected' && joined) ui.notify(`${detail} Your game goes on; click the status to try again.`, 8);
  });
  client.on('welcome', (m) => {
    const again = joined;
    welcome = m; receivedAt = performance.now(); offsetUsed = null;
    shareClock(true);
    if (m.npc > 0) students.useServer({ ask: (n) => client.askStudent(n), now: () => client.serverNow() }); // the server's students, the same for everyone
    else { students.useLocal(); students.resync(); } // a server without students: the browser's own, at the server's time
    remotes.clear(); // a fresh picture of who is around follows
    if (indoors) client.indoors(indoors);
    character.wear(m.ap.record);
    ui.setCount(m.online, m.capacity);
    hud.setOnline(true);
    if (m.why === 'conflict') ui.notify('Someone on campus had exactly your look, so you have a new one. It is saved in this browser.', 7);
    else if (m.why === 'invalid' || m.why === 'version') ui.notify('Your saved look could not be used, so you have a new one.', 6);
    else if (again) ui.notify('Reconnected to the campus.', 3);
    joined = true;
  });
  client.on('add', (m) => remotes.add(m.p, client.serverNow() ?? Date.now()));
  client.on('rm', (m) => remotes.remove(m.n, m.why));
  client.on('u', (m) => remotes.update(m.ts, m.p, m.k));
  client.on('ap', (m) => {
    if (m.n === client.nid) { character.wear(m.ap.record); ui.notify('You have a new appearance. Everyone on campus sees it.', 4); }
    else remotes.appearance(m.n, m.ap, m.rev);
  });
  client.on('c', (m) => onCorrection(m));
  client.on('nu', (m) => students.remote?.receive(m.ts, m.p));
  client.on('nr', (m) => students.remote?.remove(m.s));
  client.on('who', (m) => onWentIn(m));
  client.on('said', (m) => students.answer(m.s, m));
  client.on('count', (m) => ui.setCount(m.online, m.capacity));
  client.on('pm', (m) => mapPlayers?.(Array.isArray(m.p) ? m.p.filter((e) => e[0] !== client.nid).map(([n, x, z]) => ({ n, x, z })) : [], 'online'));
  client.on('err', (m) => { if (m.code === 'busy') ui.notify(m.msg, 3); });

  // Leaving the page: say goodbye, so others see this player go at once
  window.addEventListener('pagehide', () => { if (joined) client.leave(); });

  return {
    url, store, client, remotes, ui, chat,
    // Join with this display name. -> the welcome; rejects with .code 'full', 'unreachable', 'replaced', 'outdated'
    async join(name) {
      store.save({ name });
      return client.join(name);
    },
    retry: () => client.retry(),
    // A spot chosen on the starting map ({ x, z, y }): the server's verdict. -> { ok, x, y, z } or { ok: false, message }
    async spawn(spot, facing) {
      try {
        const answer = await client.requestSpawn(spot.x, spot.z, facing);
        return answer.ok ? { ok: true, x: answer.x, y: answer.y, z: answer.z } : { ok: false, message: answer.msg ?? 'There is no room to stand there.' };
      } catch {
        return { ok: false, message: 'The connection to the campus was lost. Choose again once it is back.' };
      }
    },
    // The game is on screen: show the multiplayer interface
    show() { ui.setVisible(true); },
    // Every frame while on campus. focus: { x, y, z } (the player, or the drone's camera)
    frame(dt, focus) {
      shareClock();
      const state = localState();
      if (state) client.sendState(state);
      remotes.frame(dt, { serverNow: client.serverNow(), focus });
      chat.frame(dt);
    },
    // Which building the player is in now (a record id), or null: told to the server when it changes
    setIndoors(b) { if (b === indoors) return; indoors = b; client.indoors(b); },
    someoneAt: (x, z, radius = 0.65) => remotes.someoneAt(x, z, radius),
    // The starting map is open: fn(players, status) with everyone else on campus, [{ n, x, z }], at once and about once a
    // second (players [] while the connection is down; status: client status). fn null: closed, nothing more is sent
    watchPlayers(fn) {
      mapPlayers = fn;
      client.watchMap(!!fn);
      if (fn && client.status !== 'online') fn([], client.status);
    },
    leave() { client.leave(); remotes.clear(); students.useLocal(); clock.unshare(); hud.setOnline(false); ui.setVisible(false); joined = false; },
    get online() { return client.status === 'online'; },
    get status() { return client.status; },
    get nid() { return client.nid; },
  };
}
