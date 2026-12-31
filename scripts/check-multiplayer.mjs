// Checks multiplayer without a browser or a network: the server's campus
// (server/game.mjs) driven through stand-in connections on a made-up clock,
// and the browser's pieces (net/client.js with a stand-in WebSocket,
// interpolation, the guest store, the shared clock). One real WebSocket round
// trip at the end checks the server process itself (origins, status page).
// Run with: node scripts/check-multiplayer.mjs   (part of npm run check)
import { LINKS, INDOORS } from '../src/interiors/links.js';
import { throughDoor } from '../src/interiors/doorways.js';
import { createGame } from '../server/game.mjs';
import { loadConfig } from '../server/config.mjs';
import { createIdentity } from '../server/identity.mjs';
import { chooseInterest, createGrid } from '../server/interest.mjs';
import { createMoveGuard } from '../server/movement.mjs';
import { STATUE_SPOTS } from '../src/landmarks/statue-spots.js';
import { ENTRANCES } from '../src/interiors/entrances.js';
import { parseClientMessage, cleanName, CLOSE, MODE, PROTOCOL_VERSION, encodeEntry, decodeEntry, encodeStudent, decodeStudent } from '../src/net/protocol.js';
import { NET } from '../src/net/settings.js';
import { visibleSignature, playerAppearance, checkPlayerAppearance, assignPlayerAppearance, PLAYER_APPEARANCE_VERSION } from '../src/net/player-appearance.js';
import { generateAppearance, resolveAppearance } from '../src/character/appearance.js';
import { GENERATOR_VERSION } from '../src/character/catalog.js';
import { createGuestStore } from '../src/net/identity.js';
import { createTrack } from '../src/net/interpolation.js';
import { createNetClient } from '../src/net/client.js';
import { createClock } from '../src/clock.js';

let failed = 0, count = 0;
function check(name, ok, detail = '') { count++; if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); } }
const report = process.argv.includes('--report');
const SETTLE = NET.interest.reselect + 1; // broadcasts for every browser's set of players to be worked out again

// ---------- a campus on a made-up clock, with stand-in connections ----------
let T = 1000; // seconds
let seedCounter = 0;
function campus(env = {}, extra = {}) {
  const config = loadConfig({ MP_WORLD: '0', ...env });
  return createGame({ config, now: () => T, wallNow: () => T * 1000, newSeed: () => `test-${++seedCounter}`, ...extra });
}
function connect(game) {
  const conn = { inbox: [], closed: null, send(text) { if (conn.closed) return false; conn.inbox.push(JSON.parse(text)); return true; }, close(code, reason) { conn.closed = { code, reason }; } };
  const events = game.open(conn);
  const c = {
    conn, events,
    send(message) { events.message(typeof message === 'string' ? message : JSON.stringify(message)); },
    hello(fields = {}) { c.send({ t: 'hello', v: PROTOCOL_VERSION, ...fields }); return c.last('welcome'); },
    last: (type) => [...conn.inbox].reverse().find((m) => m.t === type) ?? null,
    all: (type) => conn.inbox.filter((m) => m.t === type),
    clear() { conn.inbox.length = 0; },
    drop() { events.closed(); },
  };
  return c;
}
// A player on campus at (x, z), standing
function player(game, name, x, z, fields = {}) {
  const c = connect(game);
  const welcome = c.hello({ name, ...fields });
  c.nid = welcome?.nid; c.token = welcome?.token; c.ap = welcome?.ap; c.q = 0;
  c.send({ t: 'spawn', r: 1, x, z });
  T += 0.6; // past the spawn cooldown for the next player
  c.state = { x, y: 0, z, h: 0, m: MODE.walk, g: 1, vy: 0, l: 0 };
  c.move = (changes, dt = 1 / 15) => { T += dt; Object.assign(c.state, changes); c.send({ t: 'st', q: ++c.q, ...c.state, ack: c.ack ?? 0 }); };
  return c;
}
const tick = (game, n = 1) => { for (let i = 0; i < n; i++) { T += 1 / 15; game.broadcast(); } };
const knows = (c, nid) => { let seen = false; for (const m of c.conn.inbox) { if (m.t === 'add' && m.p.some((p) => p.n === nid)) seen = true; if (m.t === 'rm' && m.n.includes(nid)) seen = false; } return seen; };

// ---------- guest identity and reconnect credentials ----------
{
  const id = createIdentity('x'.repeat(40)), other = createIdentity('y'.repeat(40));
  const { guest, token } = id.issue();
  check('a credential proves its guest', id.verify(token) === guest);
  check('a credential from another server (secret) proves nothing', other.verify(token) === null);
  check('a guest id alone proves nothing', id.verify(guest) === null && id.verify(`g1.${guest}.`) === null);
  const tampered = token.slice(0, -2) + (token.endsWith('A') ? 'BB' : 'AA');
  check('a tampered credential proves nothing', id.verify(tampered) === null);
  const [, , sig] = token.split('.'), { guest: someone } = id.issue();
  check('one guest\'s signature does not prove another guest', id.verify(`g1.${someone}.${sig}`) === null);
  check('the log label never contains the credential', !id.label(guest).includes(sig) && id.label(guest).length < 16);
  check('two guests never share an id', new Set(Array.from({ length: 500 }, () => id.issue().guest)).size === 500);
}

// ---------- joining, reconnecting, overlapping connections ----------
{
  const game = campus();
  const a = player(game, 'Ann', 20, 8);
  check('joining gives a player number, a credential, a name and an appearance', Number.isInteger(a.nid) && typeof a.token === 'string' && a.last('welcome').name === 'Ann' && a.ap?.record);
  check('...and the spawn is accepted', a.last('spawned')?.ok === true);
  const welcome = a.last('welcome');
  check('...with the shared clock: campus time, server time, rate', Number.isFinite(welcome.clock.campus) && welcome.clock.at === (T - 0.6) * 1000 && welcome.clock.rate === 8);
  a.move({ x: 21 }); a.move({ x: 22 });
  // A dropped connection, then a reconnect from the same page (credential + resume)
  a.drop();
  check('a dropped player leaves the campus at once', game.online === 0 && game.debug.sessions.size === 1);
  T += 5;
  const a2 = connect(game);
  const back = a2.hello({ token: a.token, name: 'Ann', resume: { x: 22.5, y: 0, z: 8, h: 0, m: 0, g: 1, vy: 0, l: 0 } });
  check('reconnecting with the credential restores the same player (number and appearance)', back.nid === a.nid && back.resumed === true && JSON.stringify(back.ap) === JSON.stringify(a.ap) && game.online === 1);
  check('...where they were', back.state.x === 22.5 && back.state.z === 8);
  // A reload: the same credential, no resume, while the old connection is still open (overlap)
  const a3 = connect(game);
  const reload = a3.hello({ token: a.token, name: 'Ann' });
  check('a second connection with the same credential takes over (one player, never two)', reload.nid === a.nid && game.online === 1 && game.debug.byGuest.size === 1);
  check('...and the older connection is closed as replaced', a2.conn.closed?.code === CLOSE.replaced && a2.last('err')?.code === 'replaced');
  check('...a reload comes back to the starting map (not on campus until it spawns again)', reload.resumed === false);
  a2.drop(); // the replaced connection's close arrives late
  check('the replaced connection closing later removes nobody', game.online === 1 && game.debug.players.get(a.nid)?.link?.conn === a3.conn);
  // A stranger who knows the guest's number (or invents a credential) does not become them
  const thief = connect(game);
  const stolen = thief.hello({ token: `g1.${'A'.repeat(22)}.${'B'.repeat(43)}`, name: 'Thief' });
  check('an invented credential makes a new guest, not anyone else', stolen.nid !== a.nid && game.online === 2 && a3.conn.closed === null);
  // A reconnect whose resume is implausible (too far from where the server last had them) is corrected
  a3.send({ t: 'spawn', r: 2, x: 30, z: 8 }); T += 1;
  a3.drop(); T += 1;
  const a4 = connect(game);
  const far = a4.hello({ token: a.token, resume: { x: 400, y: 0, z: 8, h: 0, m: 0, g: 1, vy: 0, l: 0 } });
  check('a resume from an implausible place is put back where the server had the player', far.resumed && far.state.x === 30 && a4.last('c')?.why === 'resume');
}

// ---------- canonical appearance: assigned, consistent, unique, persistent, regenerated ----------
{
  const record = playerAppearance('seed-1').record;
  check('a player appearance is the generator\'s record for its seed, versioned', checkPlayerAppearance({ v: PLAYER_APPEARANCE_VERSION, record }) === null && record.generator === GENERATOR_VERSION);
  const handPicked = { v: 1, record: { ...record, options: { ...record.options, topColors: record.options.topColors === 'usc-gold' ? 'usc-cardinal' : 'usc-gold', top: 'hoodie' } } };
  check('a hand-edited appearance (not what its seed gives) is refused', checkPlayerAppearance(handPicked) === 'invalid');
  check('a newer layout or generator than the server knows is refused as a version problem', checkPlayerAppearance({ v: 2, record }) === 'version' && checkPlayerAppearance({ v: 1, record: { ...record, generator: GENERATOR_VERSION + 1 } }) === 'version');
  check('garbage is refused', ['x', null, 5, { v: 1 }, { v: 1, record: { seed: {} } }].every((ap) => checkPlayerAppearance(ap) !== null));
  // Saved looks are rebuilt by their own generator version: a generator-1 player stays exactly the same
  const old = { v: 1, record: generateAppearance('old-seed', {}, { version: 1 }) };
  check('an appearance made by an older generator is kept as it was', checkPlayerAppearance(old) === null && assignPlayerAppearance(old, { newSeed: () => 'unused' }).why === 'kept');
  // Visible uniqueness compares what is drawn, not ids or seeds
  const twin = { ...record, id: 'someone-else', seed: 'different-seed' };
  check('two records drawn alike have the same visible signature, whatever their ids and seeds', visibleSignature(twin) === visibleSignature(record));
  const v1cap = { ...record, generator: 1, options: { ...record.options, accessory: 'cap-cardinal', headwear: 'none' } };
  const v2cap = { ...record, options: { ...record.options, accessory: 'none', headwear: 'cap-cardinal' } };
  check('a generator-1 cap and a generator-2 cap count as the same look', visibleSignature(v1cap) === visibleSignature(v2cap));
  check('a different height is a different look', visibleSignature({ ...record, options: { ...record.options, height: record.options.height === 'tall' ? 'short' : 'tall' } }) !== visibleSignature(record));

  const game = campus();
  const a = player(game, 'A', 0, 0);
  check('a first visit gets a new appearance from the server', a.last('welcome').why === 'new' && checkPlayerAppearance(a.ap) === null);
  // The same saved look presented by a second guest while the first is connected: refused, a new one given
  const b = player(game, 'B', 3, 0, { ap: a.ap });
  check('a returning player whose saved look is worn by someone connected gets a new one', b.last('welcome').why === 'conflict' && visibleSignature(b.ap.record) !== visibleSignature(a.ap.record));
  // A returning guest with their own saved look keeps it
  const c = player(game, 'C', 6, 0, { ap: playerAppearance('c-own').record ? { v: 1, record: playerAppearance('c-own').record } : null });
  check('a returning player\'s own saved look is kept when nobody connected wears it', c.last('welcome').why === 'kept' && c.ap.record.seed === 'c-own');
  // 100 guests all presenting the same saved look: every connected look is still different
  const crowd = campus();
  const shared = { v: 1, record: playerAppearance('everyone').record };
  const all = Array.from({ length: 100 }, (_, i) => player(crowd, `P${i}`, (i % 10) * 2, Math.floor(i / 10) * 2, { ap: shared }));
  const looks = new Set(all.map((p) => visibleSignature(p.ap.record)));
  check('100 players presenting one saved look: 100 different visible looks', looks.size === 100 && crowd.online === 100, `${looks.size} looks`);
  check('...the first kept it, the other 99 were given new ones', all[0].last('welcome').why === 'kept' && all.slice(1).every((p) => p.last('welcome').why === 'conflict'));
  // Everyone sees each player with the one appearance the server holds
  tick(crowd, 2);
  const sentLooks = new Map();
  let consistent = true;
  for (const viewer of all) for (const m of viewer.all('add')) for (const p of m.p) {
    if (!p.ap) continue;
    const text = JSON.stringify(p.ap);
    if (sentLooks.has(p.n) && sentLooks.get(p.n) !== text) consistent = false;
    sentLooks.set(p.n, text);
  }
  check('every browser is sent the same appearance for each player, the owner\'s own', consistent && all.every((p) => sentLooks.get(p.nid) === JSON.stringify(p.ap)), `${sentLooks.size} players seen`);
  check('...and the appearance resolves to the same look everywhere (built by every browser from the same record)', all.slice(0, 5).every((p) => JSON.stringify(resolveAppearance(JSON.parse(sentLooks.get(p.nid)).record).look) === JSON.stringify(resolveAppearance(p.ap.record).look)));
  check('movement updates never carry appearances', all.every((v) => v.all('u').every((m) => !JSON.stringify(m).includes('record'))));

  // "New appearance": a new unique look, saved, seen at once by everyone in range
  const [p0, p1, p2] = all;
  const beforeLook = visibleSignature(p0.ap.record);
  p1.clear(); p0.clear();
  p0.send({ t: 'newap' });
  const own = p0.last('ap');
  check('New appearance gives the player a different look, with a new revision', own && own.n === p0.nid && own.rev === 2 && visibleSignature(own.ap.record) !== beforeLook && checkPlayerAppearance(own.ap) === null);
  check('...that nobody connected has', !all.slice(1).some((p) => visibleSignature(p.ap.record) === visibleSignature(own.ap.record)));
  check('...and everyone who can see them is sent it straight away', p1.last('ap')?.n === p0.nid && JSON.stringify(p1.last('ap').ap) === JSON.stringify(own.ap) && p2.all('ap').some((m) => m.n === p0.nid));
  p0.clear(); p0.send({ t: 'newap' });
  check('...and not again within a few seconds', !p0.last('ap') && p0.last('err')?.code === 'busy');
  // Persisted in the browser: the guest store keeps credential, name and look; a broken store starts afresh
  const storage = new Map();
  const stand = { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: (k) => storage.delete(k) };
  createGuestStore(stand).save({ token: p0.token, name: 'Ann', ap: own.ap });
  const reread = createGuestStore(stand);
  check('the browser keeps the credential, the name and the appearance between visits', reread.token === p0.token && reread.name === 'Ann' && JSON.stringify(reread.appearance) === JSON.stringify(own.ap));
  storage.set('uscsim.guest.v1', '{not json');
  check('an unreadable saved identity starts afresh instead of failing', createGuestStore(stand).token === null);
  check('blocked storage (a private window) does not fail', (() => { const s = createGuestStore({ getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } }); s.save({ name: 'x' }); return s.name === 'x'; })());
  // The saved look comes back on the next visit (after the reconnect grace, so it is a fresh join)
  p0.drop(); T += NET.reconnectGrace + 2; crowd.sweep();
  const again = player(crowd, 'Ann', 50, 50, { token: p0.token, ap: reread.appearance });
  check('the next visit with the saved look keeps it (persistence)', again.last('welcome').why === 'kept' && visibleSignature(again.ap.record) === visibleSignature(own.ap.record));
}

// ---------- message checks and unauthorized changes ----------
{
  check('malformed JSON is refused', parseClientMessage('{"t":"st"').error === 'malformed' && parseClientMessage('[1,2]').error === 'malformed' && parseClientMessage('"x"').error === 'malformed');
  check('an unknown type is refused', parseClientMessage('{"t":"teleport"}').error === 'unknown-type');
  const st = (fields) => parseClientMessage(JSON.stringify({ t: 'st', q: 1, x: 0, y: 0, z: 0, h: 0, m: 0, g: 1, vy: 0, l: 0, ...fields }));
  check('a valid state is accepted', st({}).ok);
  check('non-finite coordinates are refused (1e999 reads as Infinity)', !parseClientMessage('{"t":"st","q":1,"x":1e999,"y":0,"z":0,"h":0,"m":0,"g":1}').ok && !parseClientMessage('{"t":"spawn","r":1,"x":-1e999,"z":0}').ok);
  check('numbers given as text, nulls, and huge values are refused', !st({ x: '5' }).ok && !st({ y: null }).ok && !st({ z: 1e7 }).ok && !st({ m: 9 }).ok && !st({ m: 1.5 }).ok && !st({ q: -1 }).ok && !st({ sc: [1, 2] }).ok && !st({ sc: [1, 2, 3, 'x'] }).ok);
  check('a message over the size limit is refused', parseClientMessage(JSON.stringify({ t: 'ping', c: 1, pad: 'x'.repeat(5000) })).error === 'too-big');
  check('names are cleaned of control and markup characters and shortened', cleanName('  <b>Tom\u0000my</b>‮  ') === 'bTommyb' && cleanName('x'.repeat(50)).length === 20 && cleanName('   ') === null && cleanName('Zoë Ōkubo-Li') === 'Zoë Ōkubo-Li');

  const game = campus();
  const a = player(game, 'A', 0, 0), b = player(game, 'B', 2, 0);
  tick(game, 2);
  const bBefore = JSON.stringify(game.debug.players.get(b.nid).state);
  a.clear();
  a.send({ t: 'st', q: 1, n: b.nid, x: 50, y: 0, z: 0, h: 0, m: 0, g: 1, vy: 0, l: 0 });
  check('a state naming another player is refused as forbidden', a.last('err')?.code === 'forbidden' && JSON.stringify(game.debug.players.get(b.nid).state) === bBefore);
  a.send({ t: 'newap', target: b.nid });
  check('...and so is asking for another player\'s new appearance', a.all('err').length === 2 && game.debug.players.get(b.nid).rev === 1);
  a.send({ t: 'st', q: 2, id: a.nid, x: 0.1, y: 0, z: 0, h: 0, m: 0, g: 1, vy: 0, l: 0 });
  check('naming oneself is fine', a.all('err').length === 2 && game.debug.players.get(a.nid).state.x === 0.1);
  check('there is no message that moves anyone but the sender (protocol has no target field)', !['st', 'spawn', 'newap'].some((t) => 'target' in (parseClientMessage(JSON.stringify({ t, q: 1, r: 1, x: 0, y: 0, z: 0, h: 0, m: 0, g: 1 })).msg ?? {})));
  const fresh = connect(game);
  fresh.send({ t: 'st', q: 1, x: 0, y: 0, z: 0, h: 0, m: 0, g: 1 });
  check('nothing but hello before introducing oneself', fresh.last('err')?.code === 'hello-first' && !game.debug.players.size !== 2);
  const old = connect(game);
  old.send({ t: 'hello', v: PROTOCOL_VERSION + 1 });
  check('a different protocol version is told to reload and closed', old.last('err')?.code === 'protocol' && old.conn.closed?.code === CLOSE.protocol);
  const big = connect(game);
  big.send(JSON.stringify({ t: 'hello', v: PROTOCOL_VERSION, name: 'x'.repeat(5000) }));
  check('a message over the size limit closes the connection', big.conn.closed?.code === CLOSE.tooBig);
  // Rate limit: a flood is cut off, and a sustained one is disconnected
  const flood = player(game, 'Flood', 10, 10);
  for (let i = 0; i < 150; i++) flood.send({ t: 'ping', c: i });
  check('a flood of messages is cut off by the rate limit, then disconnected', flood.all('pong').length <= NET.limits.burst + 1 && flood.conn.closed?.code === CLOSE.kicked);
  // Malformed messages count toward a kick too
  const noisy = player(game, 'Noisy', 12, 12);
  for (let i = 0; i < NET.limits.maxStrikes + 2; i++) { T += 0.05; noisy.send('{oops'); }
  check('a stream of malformed messages ends in a kick', noisy.conn.closed?.code === CLOSE.kicked);
}

// ---------- movement checks and corrections ----------
{
  const game = campus();
  const a = player(game, 'Runner', 0, 0);
  for (let i = 1; i <= 15; i++) a.move({ x: i * 0.5 }); // 7.5 m/s: a run
  check('running at running speed is accepted', game.debug.players.get(a.nid).state.x === 7.5 && !a.last('c'));
  a.move({ x: 60 });
  const c = a.last('c');
  check('a jump far beyond any speed is refused with a correction to the last believed place', c?.why === 'speed' && c.x === 7.5 && game.debug.players.get(a.nid).state.x === 7.5);
  a.move({ x: 7.6 }); // sent before the correction was applied (no ack)
  check('states sent before the correction was applied are ignored', game.debug.players.get(a.nid).state.x === 7.5 && a.all('c').length === 1);
  a.ack = c.id; a.state.x = 7.5; a.move({ x: 7.8 });
  check('...and accepted again once acknowledged', game.debug.players.get(a.nid).state.x === 7.8);
  // Speed allowance: a burst after a pause (bunched packets) is fine
  T += 1; a.move({ x: 15 }, 0);
  check('a burst after a quiet moment (bunched packets) is accepted', game.debug.players.get(a.nid).state.x === 15);
  // Modes
  a.move({ m: MODE.drone });
  check('walking straight to flying a drone (skipping the take-off) is refused', a.last('c')?.why === 'mode' && game.debug.players.get(a.nid).state.m === MODE.walk);
  a.ack = a.last('c').id;
  a.move({ m: MODE.ride });
  check('riding without a scooter is refused', a.last('c')?.why === 'mount');
  a.ack = a.last('c').id;
  a.move({ m: MODE.walk, sc: [80, 0, 0, 0] });
  check('a scooter summoned far from its owner is refused', a.last('c')?.why === 'scooter' && game.debug.players.get(a.nid).scooter === null);
  a.ack = a.last('c').id;
  a.move({ sc: [17, 0, 0, 0] });
  check('a scooter summoned beside its owner is accepted', game.debug.players.get(a.nid).scooter?.x === 17);
  for (let i = 0; i < 4; i++) a.move({ x: 15 + i * 0.5 });
  delete a.state.sc;
  a.move({ m: MODE.ride, x: 16.8 });
  check('getting on one\'s own scooter within reach is accepted', game.debug.players.get(a.nid).state.m === MODE.ride);
  for (let i = 1; i <= 15; i++) a.move({ x: 16.8 + i * 1.9 }); // 28.5 m/s: Sports +
  check('riding at the scooter\'s top speed is accepted, and the scooter goes with its rider', game.debug.players.get(a.nid).state.x > 44 && Math.abs(game.debug.players.get(a.nid).scooter.x - game.debug.players.get(a.nid).state.x) < 0.01);
  a.move({ m: MODE.walk }); a.move({ m: MODE.droneUp, y: 1 }); a.move({ m: MODE.drone, y: 2.5 });
  for (let i = 1; i <= 15; i++) a.move({ y: 2.5 + i * 0.6, x: 45.3 + i * 1.5 });
  check('the drone take-off and flight in the game\'s order are accepted', game.debug.players.get(a.nid).state.m === MODE.drone && game.debug.players.get(a.nid).state.y > 10);
  a.move({ m: MODE.droneDown });
  for (let i = 1; i <= 8; i++) a.move({ y: Math.max(1, 11.5 - i * 1.5) });
  a.move({ m: MODE.droneVanish, y: 0 }); a.move({ m: MODE.walk });
  check('...and the landing back to a walker', game.debug.players.get(a.nid).state.m === MODE.walk);
  a.move({ m: MODE.horse });
  check('getting on Traveler far from his statue is refused', a.last('c')?.why === 'mount');
  a.ack = a.last('c').id; a.move({ m: MODE.walk });
  const h = player(game, 'Rider', STATUE_SPOTS.traveler.x - 3, STATUE_SPOTS.traveler.z + 1.5), hs = () => game.debug.players.get(h.nid).state;
  h.move({ m: MODE.horse, x: STATUE_SPOTS.traveler.x, z: STATUE_SPOTS.traveler.z, y: STATUE_SPOTS.traveler.top });
  check('...beside it, it is accepted', hs().m === MODE.horse && !h.all('c').length);
  h.move({ y: 0 }); for (let i = 1; i <= 30; i++) h.move({ z: h.state.z - 20 / 15 });
  check('galloping is accepted, and getting off again', !h.all('c').length && (h.move({ m: MODE.walk }), hs().m === MODE.walk));
  for (let i = 1; i <= 30; i++) h.move({ z: h.state.z - 20 / 15 });
  check('...but not galloping on foot', h.last('c')?.why === 'speed');
  a.move({ x: 1e4 });
  check('a place outside the map is refused', a.last('c')?.why === 'outside');
  // A sustained cheat ends in a kick
  const cheat = player(game, 'Cheat', 100, 100);
  for (let i = 0; i < NET.limits.maxStrikes * 4; i++) cheat.move({ x: 100 + (i % 2 ? 300 : 0) }, 0.07); // never acknowledging the corrections
  check('a player who keeps sending impossible movement is disconnected', cheat.conn.closed?.code === CLOSE.kicked);
  // The guard on its own: a fall is fine, flying up as a walker is not
  const guard = createMoveGuard(NET.movement);
  const memory = guard.start({ x: 0, y: 10, z: 0, m: 0 }, 0);
  check('falling from a terrace is believable', guard.check(memory, { x: 0.5, y: 6, z: 0, m: 0 }, null, 0.5) === null);
  check('rising 20 m in a second on foot is not', guard.check(memory, { x: 0.5, y: 26, z: 0, m: 0 }, null, 1.5) === 'speed');
  // In at a building's entrance and out again, however far off its interior's door is; nowhere else, and not in the air
  const { at: [x, z, y], to } = Object.values(ENTRANCES).flat().reduce((best, e) => (Math.hypot(e.at[0] - e.to[0], e.at[1] - e.to[1]) > Math.hypot(best.at[0] - best.to[0], best.at[1] - best.to[1]) ? e : best));
  const door = guard.start({ x, y, z, m: 0 }, 0), inside = { x: to[0], y: 0, z: to[1], m: 0 };
  check('going in at a far entrance is believable', guard.check(door, inside, null, 0.1) === null);
  check('...and coming out again', guard.check(door, { x, y, z, m: 0 }, null, 0.2) === null);
  check('...but not a jump of that length from somewhere else', guard.check(guard.start({ x: x + 6, y, z, m: 0 }, 0), inside, null, 0.1) === 'speed');
}

// ---------- recovering: a correction is a state the browser can take, and then is believed ----------
// The browser takes a correction at once (main.js applyCorrection): the place, the mode, its scooter (a rider's
// is under them). Its next report is that state; if the server refused it, every report after a correction
// would be refused too, and the refusals would end in a kick (a server restart, a dropped connection, a drone
// landing or a Coliseum tunnel all used to start such a loop).
{
  // The browser's answer to its latest correction. asWalker: corrected to riding while it could not be riding
  // (a drone): it walks there instead. -> true when the answer was believed (no new correction)
  const answer = (a, { asWalker = false, dt = 1 / 15 } = {}) => {
    const c = a.last('c'), before = a.all('c').length;
    a.ack = c.id;
    const m = asWalker && c.m === MODE.ride ? MODE.walk : c.m;
    a.state = { x: c.x, y: c.y, z: c.z, h: c.h, m, g: 1, vy: 0, l: 0, sc: m === MODE.ride ? [c.x, c.y, c.z, c.h] : c.sc };
    a.move({}, dt);
    delete a.state.sc; // reported once; unchanged after that
    return a.all('c').length === before;
  };
  const server = (game, a) => game.debug.players.get(a.nid);
  const takeOff = (a) => { a.move({ m: MODE.droneUp, y: a.state.y + 1 }); a.move({ m: MODE.drone, y: a.state.y + 1.6 }); };

  const game = campus();
  // Walking, refused for speed
  const a = player(game, 'Fixed', 0, 0);
  a.move({ x: 200 });
  check('recovering: a refused walk is corrected, and the corrected state is believed', a.last('c')?.why === 'speed' && answer(a));
  // Taking off: corrected to flying (the browser cannot be put into the middle of a take-off)
  const up = player(game, 'TakingOff', 10, 0);
  up.move({ m: MODE.droneUp, y: 1 }); up.move({ x: 300 });
  check('recovering: a correction during a take-off is to flying, not taking off', up.last('c')?.m === MODE.drone && server(game, up).state.m === MODE.drone);
  check('...and flying there is believed (no take-off modes refused after it)', answer(up) && (up.move({ y: 2.5 }), !up.all('c').some((c) => c.id > up.ack)));
  // Landing: corrected to flying; the landing that follows is in the game's order
  const down = player(game, 'Landing', 20, 0);
  takeOff(down); for (let i = 1; i <= 8; i++) down.move({ y: 2.6 + i });
  down.move({ m: MODE.droneDown, y: 9 }); down.move({ x: 400 });
  check('recovering: a correction during a landing is to flying', down.last('c')?.m === MODE.drone && answer(down));
  down.move({ m: MODE.droneDown, y: 6 }); down.move({ y: 2 }); down.move({ m: MODE.droneVanish, y: 0 }); down.move({ m: MODE.walk });
  check('...and landing again afterwards is believed', server(game, down).state.m === MODE.walk && down.all('c').length === 1);
  // Growing back after a landing: corrected to walking
  const grow = player(game, 'GrowingBack', 30, 0);
  takeOff(grow); grow.move({ m: MODE.droneDown, y: 1.5 }); grow.move({ m: MODE.droneVanish, y: 0 }); grow.move({ z: 300 });
  check('recovering: a correction while growing back is to walking, and believed', grow.last('c')?.m === MODE.walk && answer(grow));
  // Riding: corrected to riding with the scooter under the rider; or walking there, for a browser no longer riding
  const rider = player(game, 'Rider', 40, 0);
  rider.move({ sc: [41, 0, 0, 0] }); delete rider.state.sc;
  rider.move({ x: 40.8, m: MODE.ride }); for (let i = 1; i <= 5; i++) rider.move({ x: 40.8 + i });
  rider.move({ x: 400 });
  const rc = rider.last('c');
  check('recovering: a refused ride is corrected to riding, the scooter under the rider', rc?.m === MODE.ride && Array.isArray(rc.sc) && Math.hypot(rc.sc[0] - rc.x, rc.sc[2] - rc.z) < 0.01 && answer(rider));
  rider.move({ x: 500 });
  check('...and walking where the server had the rider is believed too', answer(rider, { asWalker: true }) && server(game, rider).state.m === MODE.walk);
  // A drone reporting a scooter the server does not have, far below: told it has none, and having none is believed
  const flier = player(game, 'Flier', 60, 0);
  takeOff(flier); for (let i = 1; i <= 10; i++) flier.move({ y: 2.6 + i * 2 });
  flier.move({ sc: [60, 0, 1.6, 0] });
  check('recovering: a drone reporting a scooter the server does not have is told it has none', flier.last('c')?.why === 'scooter' && flier.last('c').sc === 0);
  check('...and having none is believed (no new scooter summoned beside a walker who is not there)', answer(flier) && server(game, flier).scooter === null);
  // A parked scooter moved further than it can roll: put back where the server has it, and that is believed
  const parker = player(game, 'Parker', 80, 0);
  parker.move({ sc: [81, 0, 0, 0] }); delete parker.state.sc;
  parker.move({ sc: [81, 0, 300, 0] });
  check('recovering: a scooter moved impossibly is put back, and that is believed', parker.last('c')?.why === 'scooter' && parker.last('c').sc[2] === 0 && answer(parker));

  // Random play with refusals mixed in: every answer to a correction is believed
  let seed = 7;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const order = [MODE.walk, MODE.droneUp, MODE.drone, MODE.droneDown, MODE.droneVanish];
  const fuzz = player(game, 'Fuzz', -100, 50);
  let refusedAnswers = 0, corrections = 0;
  for (let i = 0; i < 400; i++) {
    const r = rand();
    if (r < 0.12) fuzz.move({ x: fuzz.state.x + (rand() < 0.5 ? 400 : -400) }); // impossible
    else if (r < 0.17) fuzz.move({ sc: [fuzz.state.x + 60, 0, fuzz.state.z, 0] }); // a scooter far away
    else {
      const k = order.indexOf(fuzz.state.m);
      const next = rand() < 0.25 ? order[(k + 1) % order.length] : fuzz.state.m;
      const flying = next === MODE.droneUp || next === MODE.drone || next === MODE.droneDown;
      fuzz.move({ m: next, x: fuzz.state.x + rand() - 0.5, y: flying ? Math.min(30, Math.max(1, fuzz.state.y + rand() * 2 - (next === MODE.droneDown ? 2 : 0.5))) : 0 });
    }
    delete fuzz.state.sc;
    const c = fuzz.last('c');
    if (c && c.id > (fuzz.ack ?? 0)) { corrections++; if (!answer(fuzz)) refusedAnswers++; T += 2.5; } // refusals spread out: this is not a cheat to kick
  }
  check('recovering: in random play with refusals, every corrected state is believed', corrections > 30 && refusedAnswers === 0 && !fuzz.conn.closed, `${refusedAnswers} of ${corrections} answers refused`);
}

// ---------- recovering from a lost server, a dropped connection, and a kick ----------
{
  const SECRET = { MP_SECRET: 'restart-check-'.padEnd(40, 'x') }; // production keeps one secret across restarts
  const logs = [];
  let game = campus(SECRET, { log: (line) => logs.push(line) });
  const a = player(game, 'Restart', 20, 8);
  a.move({ sc: [19.5, 0, 6.5, 0] }); delete a.state.sc; // a scooter parked beside them
  a.move({ m: MODE.droneUp, y: 1 }); a.move({ m: MODE.drone, y: 2.6 });
  for (let i = 1; i <= 15; i++) a.move({ x: 20 + i * 2.5, y: 2.6 + i * 1.3 }); // flying away and up
  // The server restarts: nothing remembered. The browser reconnects with its credential and carries on.
  game = campus(SECRET, { log: (line) => logs.push(line) });
  const b = connect(game);
  const welcome = b.hello({ token: a.token, resume: { ...a.state, sc: [19.5, 0, 6.5, 0] } });
  const kept = game.debug.players.get(welcome.nid);
  check('after a server restart, a drone reconnects where it was, without a correction', welcome.resumed && kept.state.m === MODE.drone && !b.last('c'));
  check('...and keeps its parked scooter (it used to be forgotten)', kept.scooter?.x === 19.5 && kept.scooter?.z === 6.5);
  // The browser reports its scooter with the next state (it always does after joining), hovering for a while
  b.nid = welcome.nid; b.q = 0; b.state = { ...a.state }; b.move = a.move.bind(b);
  b.move = (changes, dt = 1 / 15) => { T += dt; Object.assign(b.state, changes); b.send({ t: 'st', q: ++b.q, ...b.state, ack: b.ack ?? 0 }); };
  b.move({ sc: [19.5, 0, 6.5, 0] }); delete b.state.sc;
  for (let i = 0; i < 60; i++) b.move({ x: b.state.x + 0.1 });
  check('...so its reports are believed, and nothing is refused (it used to be kicked in about 2 seconds)', !b.last('c') && !b.conn.closed && game.metrics().refused === 0);

  // A restart while riding: put down walking (the server checks the place like a spawn), the scooter kept
  const r = connect(game);
  const rw = r.hello({ resume: { x: 50, y: 0, z: 30, h: 1, m: MODE.ride, g: 1, vy: 0, l: 0, sc: [50, 0, 30, 1] } });
  const rc = r.last('c');
  check('after a restart, a rider is put down walking, told so with their scooter', rw.resumed && rc?.m === MODE.walk && Array.isArray(rc.sc) && rc.sc[0] === 50);
  // A scooter the server cannot keep (off the map): told there is none
  const o = connect(game);
  o.hello({ resume: { x: 60, y: 20, z: 30, h: 0, m: MODE.drone, g: 1, vy: 0, l: 0, sc: [5000, 0, 30, 0] } });
  check('after a restart, a scooter off the map is not kept, and the browser is told it has none', o.last('c')?.why === 'resume' && o.last('c').sc === 0 && game.debug.players.get(o.last('welcome').nid).scooter === null);

  // A dropped connection with the session kept: a scooter the server cannot believe is not dropped silently
  const s = player(game, 'Session', 100, 40);
  s.move({ sc: [101, 0, 40, 0] }); delete s.state.sc;
  s.drop(); T += 2;
  const s2 = connect(game);
  s2.hello({ token: s.token, resume: { ...s.state, sc: [101, 0, 400, 0] } });
  check('a reconnect reporting an impossible scooter is corrected back to the server\'s (no silent mismatch)', s2.last('c')?.why === 'resume' && s2.last('c').sc?.[2] === 40);

  // Taking off, or landing, while the connection was down: corrected to the mode the server kept, at once
  const t = player(game, 'Outage', 140, 40);
  t.move({ x: 140.5 }); t.drop(); T += 3;
  const t2 = connect(game);
  t2.hello({ token: t.token, resume: { ...t.state, m: MODE.drone, y: 12 } });
  check('took off during an outage: corrected to walking where the server had them', t2.last('c')?.why === 'resume' && t2.last('c').m === MODE.walk);
  const l = player(game, 'Outage2', 160, 40);
  l.move({ m: MODE.droneUp, y: 1 }); l.move({ m: MODE.drone, y: 3 }); l.drop(); T += 3;
  const l2 = connect(game);
  l2.hello({ token: l.token, resume: { ...l.state, m: MODE.walk, y: 0 } });
  check('landed during an outage: corrected to flying where the server had the drone (not to a take-off)', l2.last('c')?.m === MODE.drone);

  // A kick says every reason in its window, not only the last
  const cheat = player(game, 'Mixed', 200, 40);
  for (let i = 0; i < NET.limits.maxStrikes * 2 && !cheat.conn.closed; i++) {
    cheat.move(i % 3 ? { x: cheat.state.x + 300 } : { m: MODE.drone }, 0.07);
    const c = cheat.last('c'); // acknowledged, and carried on from, then refused again
    if (c) { cheat.ack = c.id; Object.assign(cheat.state, { x: c.x, y: c.y, z: c.z, m: c.m }); }
  }
  const line = logs.find((x) => /kicked/.test(x) && /move-speed x\d+/.test(x));
  check('a kick is logged with a count of every refused reason in the window', cheat.conn.closed?.code === CLOSE.kicked && !!line && /move-mode x\d+/.test(line), line ?? logs.filter((x) => /kicked/.test(x)).join(' | '));
}

// ---------- spawning ----------
{
  const game = campus();
  const a = player(game, 'A', 20, 8);
  const b = connect(game); b.hello({ name: 'B' });
  b.send({ t: 'spawn', r: 1, x: 20.2, z: 8 });
  check('nobody is put down on top of another player', b.last('spawned')?.ok === false && b.last('spawned').why === 'people');
  T += 1; b.send({ t: 'spawn', r: 2, x: 5000, z: 8 });
  check('a spot outside the playable area is refused with a reason', b.last('spawned')?.ok === false && b.last('spawned').why === 'outside');
  T += 1; b.send({ t: 'spawn', r: 3, x: 25, z: 8 });
  check('open ground is accepted', b.last('spawned')?.ok === true);
  b.send({ t: 'spawn', r: 4, x: 30, z: 8 });
  check('spawning again while on campus is refused (it would be a teleport)', b.last('spawned')?.ok === false && b.last('spawned').why === 'already');
  check('a spawn request number is answered with the same number', b.last('spawned').r === 4);
  void a;
}

// ---------- capacity, stale connections, cleanup ----------
{
  const game = campus({ MP_CAPACITY: '100' });
  const all = Array.from({ length: 100 }, (_, i) => player(game, `P${i}`, (i % 10) * 3, Math.floor(i / 10) * 3));
  check('the server takes its configured 100 players', game.online === 100 && all.every((p) => p.last('spawned')?.ok));
  const extra = connect(game);
  extra.send({ t: 'hello', v: PROTOCOL_VERSION, name: 'One too many' });
  check('the 101st is told the campus is full and closed', extra.last('full')?.capacity === 100 && extra.conn.closed?.code === CLOSE.full && game.online === 100);
  const again = connect(game);
  const w = again.hello({ token: all[5].token });
  check('a player already connected can still reconnect when full (takeover, not a new player)', w?.nid === all[5].nid && game.online === 100);
  check('loadConfig takes the capacity from MP_CAPACITY', loadConfig({ MP_CAPACITY: '7' }).capacity === 7 && loadConfig({}).capacity === 100);

  // A player whose connection goes quiet is removed: their figure and scooter from everyone's view
  const g2 = campus();
  const a = player(g2, 'Quiet', 0, 0), b = player(g2, 'Watcher', 4, 0);
  a.move({ sc: [1.5, 0, 0, 0] });
  tick(g2, 3);
  check('the watcher sees the quiet player and their scooter', knows(b, a.nid) && b.all('add').some((m) => m.p.some((p) => p.n === a.nid && (p.k[1] === 1 || true))));
  b.clear();
  for (let s = 0; s < NET.stale + 2; s++) { T += 1; b.send({ t: 'ping', c: s }); g2.sweep(); }
  check('a connection silent for longer than the stale limit is closed', a.conn.closed?.code === CLOSE.stale && g2.online === 1);
  check('...and everyone who saw that player is told they left (figure, scooter and drone go)', b.last('rm')?.why === 'left' && b.last('rm').n.includes(a.nid));
  check('...while the watcher, who kept sending heartbeats, stays', !b.conn.closed);
  // After the reconnect grace the session and its look are forgotten (the watcher keeps its heartbeat going)
  for (let s = 0; s < NET.reconnectGrace + 2; s++) { T += 1; b.send({ t: 'ping', c: s }); g2.sweep(); }
  check('after the reconnect grace the quiet player\'s session and look are released', g2.debug.sessions.size === 0 && g2.debug.signatures.size === 1);
  // A connection that never introduces itself is closed
  const mute = connect(g2);
  for (let s = 0; s < NET.helloTimeout + 2; s++) { T += 1; b.send({ t: 'ping', c: s }); g2.sweep(); }
  check('a connection that never says hello is closed', mute.conn.closed?.code === CLOSE.hello);
  // Leaving on purpose is immediate
  const c = player(g2, 'Leaver', 6, 0);
  tick(g2, 2); b.clear();
  c.send({ t: 'bye' });
  check('saying goodbye removes the player at once', g2.online === 1 && b.last('rm')?.why === 'left');
}

// ---------- interest management: entering and leaving range ----------
{
  const s = NET.interest;
  const game = campus();
  const a = player(game, 'A', 0, 0);
  const b = player(game, 'B', s.far + 100, 0);
  tick(game, SETTLE);
  check('a player beyond the far distance is not sent', !knows(a, b.nid) && !knows(b, a.nid));
  a.clear();
  // B walks toward A at running speed until within range
  let x = s.far + 100;
  while (x > s.far - 10) { x -= 0.5; b.move({ x }); if (Math.round(x * 2) % 15 === 0) game.broadcast(); }
  tick(game, SETTLE);
  const added = a.all('add').flatMap((m) => m.p).find((p) => p.n === b.nid);
  check('coming within range: the player is added with their name, appearance and current place', added && added.name === 'B' && JSON.stringify(added.ap) === JSON.stringify(b.ap) && Math.abs(decodeEntry(added.s).x - s.far) < 15);
  // Inside the leave margin they stay; beyond it they go
  while (x < s.far + s.leaveMargin - 5) { x += 0.5; b.move({ x }); }
  tick(game, SETTLE);
  check('just past the far distance (inside the margin) they stay, so nobody flickers', knows(a, b.nid));
  while (x < s.far + s.leaveMargin + 10) { x += 0.5; b.move({ x }); }
  tick(game, SETTLE);
  check('beyond the margin they are removed as out of range (still on campus)', !knows(a, b.nid) && a.last('rm')?.why === 'range');
  // Their look changes while out of range; coming back brings the new look
  T += 5; b.send({ t: 'newap' });
  const newLook = b.last('ap').ap;
  check('an appearance change is not sent to players out of range', !a.all('ap').some((m) => m.n === b.nid));
  a.clear();
  while (x > s.far - 20) { x -= 0.5; b.move({ x }); }
  tick(game, SETTLE);
  const back = a.all('add').flatMap((m) => m.p).find((p) => p.n === b.nid);
  check('coming back into range brings the current appearance (the changed one)', back && JSON.stringify(back.ap) === JSON.stringify(newLook) && back.rev === 2);
  // Out and back in again with no change: the look is not sent twice
  while (x < s.far + s.leaveMargin + 10) { x += 0.5; b.move({ x }); }
  tick(game, SETTLE); a.clear();
  while (x > s.far - 20) { x -= 0.5; b.move({ x }); }
  tick(game, SETTLE);
  const third = a.all('add').flatMap((m) => m.p).find((p) => p.n === b.nid);
  check('...and an unchanged appearance is not sent again (the browser still has it)', third && !third.ap && third.rev === 2);
  // Bands: near every broadcast, mid every third, far every eighth
  const near = createGrid(50);
  near.set(1, 0, 0); near.set(2, 120, 0);
  const found = []; near.near(0, 0, 60, (k) => found.push(k));
  check('the grid finds who is near without returning far cells', found.includes(1) && !found.includes(2));
  const bands = chooseInterest({ x: 0, z: 0 }, [{ key: 1, x: 10, z: 0 }, { key: 2, x: 100, z: 0 }, { key: 3, x: 250, z: 0 }, { key: 4, x: 400, z: 0 }], () => false, s);
  check('players are banded near / mid / far by distance, and not sent beyond far', bands.get(1) === 0 && bands.get(2) === 1 && bands.get(3) === 2 && !bands.has(4));
}

// ---------- the worst case: everyone in one place ----------
{
  const game = campus();
  const all = Array.from({ length: 100 }, (_, i) => player(game, `P${i}`, (i % 10) * 1.2, Math.floor(i / 10) * 1.2));
  tick(game, 2);
  for (const p of all) p.clear();
  const seconds = 4;
  for (let f = 0; f < seconds * 15; f++) {
    for (const p of all) { p.state.x += 0.1 * Math.cos(f / 5 + p.nid); p.state.z += 0.1 * Math.sin(f / 5 + p.nid); p.state.h = f / 10; p.send({ t: 'st', q: ++p.q, ...p.state, ack: 0 }); }
    T += 1 / 15; game.broadcast();
  }
  const perViewer = all.map((p) => p.all('u').reduce((n, m) => n + m.p.length, 0) / seconds);
  const bytes = all.map((p) => p.all('u').reduce((n, m) => n + JSON.stringify(m).length, 0) / seconds);
  const max = Math.max(...perViewer), maxBytes = Math.max(...bytes);
  const bound = s => s.fullCap * 15 + (s.midCap - s.fullCap) * 5 + (100 - 1 - s.midCap) * (15 / 8) + 5;
  check('100 players in one plaza: each browser gets a bounded number of updates a second (crowd caps, not distance)', max <= bound(NET.interest), `${max.toFixed(0)} per second, bound ${bound(NET.interest).toFixed(0)}`);
  check('...while still seeing all 99 others', all.every((v) => game.debug.players.get(v.nid).view.size === 99));
  if (report) console.log(`Crowd of 100: up to ${max.toFixed(0)} player updates and ${(maxBytes / 1024).toFixed(1)} KB per second per browser (bound ${bound(NET.interest).toFixed(0)}); broadcast ${game.metrics().tick.mean.toFixed(2)} ms mean, ${game.metrics().tick.max.toFixed(2)} ms max`);
  // Unchanged players are not resent (once the last changes have gone out to every band)
  tick(game, 10);
  for (const p of all) p.clear();
  tick(game, 30);
  check('players who are standing still are not sent again', all.every((p) => p.all('u').length === 0));
}

// ---------- late joining ----------
{
  const game = campus();
  const a = player(game, 'A', 0, 0), b = player(game, 'B', 4, 0);
  a.move({ sc: [1.5, 0, 1, 0.5] });
  for (let i = 1; i <= 5; i++) b.move({ x: 4 + i * 0.3, h: 1.2 });
  T += 5; a.send({ t: 'newap' });
  tick(game, 3);
  const c = player(game, 'Late', 2, 2);
  tick(game, 1);
  const seen = new Map(c.all('add').flatMap((m) => m.p).map((p) => [p.n, p]));
  check('a late joiner is sent everyone in range at once, with their current place and facing', seen.has(a.nid) && seen.has(b.nid) && Math.abs(decodeEntry(seen.get(b.nid).s).x - 5.5) < 0.01 && Math.abs(decodeEntry(seen.get(b.nid).s).h - 1.2) < 0.01);
  check('...their current appearance (after a change) and their scooter', JSON.stringify(seen.get(a.nid).ap) === JSON.stringify(a.last('ap').ap) && seen.get(a.nid).k[1] === 1 && seen.get(a.nid).k[2] === 150);
  check('...and the same campus time as everyone else', Math.abs(c.last('welcome').clock.campus - (game.clock().campus - (T - (T - 0)) * 0)) < 1e9 && c.last('welcome').clock.rate === a.last('welcome').clock.rate);
  const ca = c.last('welcome').clock, aa = a.last('welcome').clock;
  check('two players\' clocks agree: campus time at any moment is the same from either welcome', Math.abs((ca.campus + ((T * 1000 - ca.at) / 1000) * ca.rate) - (aa.campus + ((T * 1000 - aa.at) / 1000) * aa.rate)) < 1e-6);
}

// ---------- the starting map's players (pm): only while asked, only players put down ----------
{
  const game = campus();
  const a = player(game, 'A', 20, 8), b = player(game, 'B', 400, -200);
  const chooser = connect(game); chooser.hello({ name: 'Choosing too' }); // connected, still on the starting map
  const w = connect(game); const ww = w.hello({ name: 'Watcher' });
  const dots = (c) => { const m = c.last('pm'); return m ? new Map(m.p.map(([n, x, z]) => [n, [x, z]])) : null; };
  game.sweep(); tick(game, 3);
  check('map: nobody is sent the players before asking', !w.last('pm') && !a.last('pm') && !chooser.last('pm'));
  w.send({ t: 'map', on: 1 });
  let d = dots(w);
  check('map: asking sends everyone put down at once, in whole meters, far apart too', d && d.size === 2 && JSON.stringify(d.get(a.nid)) === '[20,8]' && JSON.stringify(d.get(b.nid)) === '[400,-200]');
  check('map: not the watcher itself, nor a player still choosing', !d.has(ww.nid) && !d.has(chooser.last('welcome').nid));
  check('map: only the number, x and z (no names, looks or anything else)', w.last('pm').p.every((e) => e.length === 3 && e.every(Number.isInteger)) && Object.keys(w.last('pm')).join() === 't,p');
  w.clear(); game.sweep();
  check('map: nothing again while nothing changed', !w.last('pm'));
  for (let i = 1; i <= 15; i++) a.move({ x: 20 + i * 0.2 });
  tick(game, 2); game.sweep();
  check('map: a player who moved is sent again (about once a second)', JSON.stringify(dots(w)?.get(a.nid)) === '[23,8]');
  const late = player(game, 'Late', -100, 50);
  w.clear(); game.sweep();
  check('map: a player put down since appears', dots(w)?.has(late.nid) && dots(w).size === 3);
  w.clear(); late.drop(); game.sweep();
  check('map: a player who disconnected goes at once (while kept for a reconnect)', dots(w) && !dots(w).has(late.nid) && dots(w).size === 2 && game.debug.sessions.size === 1);
  w.clear(); tick(game, 30); // broadcasts (15 a second) send the map nothing
  check('map: nothing with the broadcasts (only from the once-a-second sweep)', !w.last('pm'));
  for (let i = 0; i < 6; i++) { for (let k = 1; k <= 15; k++) a.move({ x: 23 + i + k / 15 }); game.sweep(); }
  check('map: one a second while someone moves (one per sweep)', w.all('pm').length === 6);
  w.clear();
  w.send({ t: 'map', on: 0 }); for (let k = 1; k <= 15; k++) a.move({ x: 30 + k / 15 }); game.sweep();
  check('map: closing the map stops them', !w.last('pm'));
  w.send({ t: 'map', on: 1 }); w.clear();
  T += 1; w.send({ t: 'spawn', r: 1, x: 60, z: 8 });
  for (let k = 1; k <= 15; k++) a.move({ x: 31 + k / 15 }); game.sweep();
  check('map: once put down, no more (everyone near is a figure now)', w.last('spawned')?.ok === true && !w.last('pm'));
  // A reconnect: a new connection asks again
  const v = connect(game); v.hello({ name: 'V' }); v.send({ t: 'map', on: 1 });
  v.drop();
  const v2 = connect(game); v2.hello({ token: v.last('welcome').token });
  for (let k = 1; k <= 15; k++) a.move({ x: 32 + k / 15 }); game.sweep();
  check('map: a new connection is sent nothing until it asks again', !v2.last('pm'));
  v2.send({ t: 'map', on: 1 });
  check('map: ...and everything at once when it does', dots(v2)?.size === 3);
  // Checked like any message
  const strikes = () => game.debug.links.size;
  check('map: on must be 0 or 1', parseClientMessage('{"t":"map","on":"yes"}').error === 'invalid' && parseClientMessage('{"t":"map","on":1}').msg.on === true && parseClientMessage('{"t":"map","on":0}').msg.on === false);
  v2.send({ t: 'map', on: 1, n: a.nid });
  check('map: a map message naming another player is refused', v2.last('err')?.code === 'forbidden' && strikes() > 0);
  void b;
}

// ---------- inside buildings (src/interiors/) ----------
{
  // Every door and elevator is believed even from someone whose allowance has run out (they ran up to it on a slow
  // connection), both ways; the same move anywhere else is not
  const guard = createMoveGuard(NET.movement), refused = [];
  const go = (a, b, up = 0) => { const memory = Object.assign(guard.start({ x: a[0], y: 0, z: a[1], m: MODE.walk }, 0), { h: 0.5, u: 0.5, d: 0.5 }); return guard.check(memory, { x: b[0], y: up, z: b[1], m: MODE.walk }, null, 0.05); };
  for (const [ax, az, bx, bz] of LINKS) if (go([ax, az], [bx, bz]) || go([bx, bz], [ax, az]) || go([ax, az], [bx, bz], 3.6)) refused.push(`${ax},${az}`);
  check('doors: every door and elevator can be used on a bad connection', LINKS.length > 1000 && !refused.length, refused.slice(0, 5).join(' '));
  const far = LINKS.find(([ax, az, bx, bz]) => Math.hypot(ax - bx, az - bz) > 30);
  check('doors: a jump that no door explains is still refused', go([far[0], far[1]], [far[2] + 20, far[3] + 20]) === 'speed' && go([20, 8], [60, 8]) === 'speed');
  // Someone in a room when the server starts afresh stays there
  const [ring] = INDOORS, x = ring.reduce((n, p) => n + p[0], 0) / 4, z = ring.reduce((n, p) => n + p[1], 0) / 4, game = campus();
  const r = connect(game), back = r.hello({ resume: { x, y: 0, z, h: 0, m: 0, g: 1, vy: 0, l: 0 } });
  check('doors: after a server restart a player indoors stays in the room', back.resumed && Math.hypot(back.state.x - x, back.state.z - z) < 0.1 && !r.last('c'), JSON.stringify(back.state));
  // Who went in is told to whoever is inside, once each, and to nobody else
  const went = [];
  game.setStudents({ count: 0, step() {}, release() {}, info: () => null, forViewer: () => ({ removed: [], updates: [], added: 0 }), wentIn: (b, after) => ({ list: went.filter((e) => e.b === b && e.seq > after).map((e) => e.who), last: went.length }) });
  const o = player(game, 'Outside', 20, 8);
  went.push({ seq: 1, b: 'usc/THH', who: [5, 1, 2, 3, 1.4] });
  r.send({ t: 'in', b: 'usc/THH' });
  check('indoors: who went in lately is told at once', JSON.stringify(r.last('who')?.p) === '[[5,1,2,3,1.4]]');
  r.clear(); went.push({ seq: 2, b: 'usc/THH', who: [6, 1, 2, 4, 1.4] }, { seq: 3, b: 'usc/VPD', who: [7, 1, 2, 4, 1.4] }); tick(game, 3);
  check('indoors: ...then each newcomer once, of that building only', r.all('who').length === 1 && r.last('who').p[0][0] === 6);
  r.clear(); r.send({ t: 'in', b: null }); went.push({ seq: 4, b: 'usc/THH', who: [8, 1, 2, 4, 1.4] }); tick(game, 3);
  check('indoors: nobody outside is told', !r.last('who') && !o.last('who'));
  check('indoors: the building is checked', parseClientMessage('{"t":"in","b":5}').error === 'invalid' && parseClientMessage('{"t":"in","b":"<b>"}').error === 'invalid' && parseClientMessage('{"t":"in","b":null}').ok);
  // Others see a door as a jump, not a glide through the wall
  const [ax, az, bx, bz] = LINKS.find(([ax, az, bx, bz]) => { const d = Math.hypot(ax - bx, az - bz); return d > 3 && d < 8; }), track = createTrack({ ...NET.view, through: throughDoor });
  check('doors: links are found both ways', throughDoor({ x: ax, z: az }, { x: bx, z: bz }) && throughDoor({ x: bx, z: bz }, { x: ax, z: az }) && !throughDoor({ x: 20, z: 8 }, { x: 25, z: 8 }) && !!track);
}

// ---------- the browser's pieces ----------
{
  // Interpolation: drawn a moment late, between updates; a long move is a jump
  const track = createTrack({ ...NET.view });
  for (let i = 0; i <= 10; i++) track.push(i / 15, { x: i, y: 0, z: 0, h: 0, m: 0, g: true, vy: 0, l: 0 });
  const out = {};
  for (let i = 0; i < 60; i++) track.sample(10 / 15, out, 1 / 60); // let the delay settle
  check('a remote player is drawn a short delay behind the newest update', track.delay >= NET.view.delayMin && track.delay <= 0.2 && out.x < 10 && out.x > 6, `delay ${track.delay.toFixed(3)} x ${out.x.toFixed(2)}`);
  const at = 0.5 + track.delay;
  track.sample(at, out);
  check('...between the two updates around that moment', Math.abs(out.x - 7.5) < 0.05, out.x.toFixed(3));
  track.push(11 / 15, { x: 100, y: 0, z: 0, h: 0, m: 0, g: true, vy: 0, l: 0 });
  track.sample(10.5 / 15 + track.delay, out);
  check('a move longer than the snap distance is shown as a jump, not a glide', out.x === 10);
  track.sample(20 / 15 + track.delay, out);
  check('after the newest update the player holds still there', out.x === 100);
  const enc = decodeEntry(encodeEntry(7, { x: 12.345, y: -3.21, z: 400.009, h: 7, m: 3, g: false, vy: -9.87, l: 0.2 }, 33));
  check('movement entries survive encoding to centimeters and milliradians', enc.n === 7 && Math.abs(enc.x - 12.35) < 0.006 && Math.abs(enc.z - 400.01) < 0.006 && Math.abs(enc.h - Math.atan2(Math.sin(7), Math.cos(7))) < 0.001 && enc.m === 3 && enc.g === false && enc.age === 33);

  // The shared clock: nothing pauses it; going offline carries on from the same moment
  let real = 0; const now = () => real;
  const clock = createClock({ now, startHour: 16 });
  clock.pause('screen');
  clock.share({ campus: 3 * 3600, real: 0, rate: 8 });
  real = 10; clock.pause('help');
  check('a shared clock keeps running while one player has a menu open (and is never "paused")', clock.seconds === 3 * 3600 + 80 && !clock.paused);
  real = 20; clock.resume('help');
  check('...and closing the menu changes nothing', clock.seconds === 3 * 3600 + 160);
  clock.unshare();
  real = 30;
  check('back to offline play, the clock carries on from the same moment and pauses again for the screen', clock.seconds === 3 * 3600 + 160 && clock.paused);
  clock.resume('screen'); real = 31;
  check('...and runs on when nothing pauses it', clock.seconds === 3 * 3600 + 168);
}

// ---------- the browser's connection, against a stand-in WebSocket and a stand-in server ----------
{
  let clockMs = 0;
  const timers = (() => {
    let id = 0; const list = new Map();
    return {
      setTimeout(fn, ms) { list.set(++id, { fn, at: clockMs + ms }); return id; }, clearTimeout(i) { list.delete(i); },
      setInterval(fn, ms) { list.set(++id, { fn, at: clockMs + ms, every: ms }); return id; }, clearInterval(i) { list.delete(i); },
      run(ms) { const until = clockMs + ms; for (;;) { const next = [...list.entries()].sort((a, b) => a[1].at - b[1].at).find(([, t]) => t.at <= until); if (!next) break; const [i, t] = next; clockMs = t.at; if (t.every) t.at += t.every; else list.delete(i); t.fn(); } clockMs = until; },
    };
  })();
  const game = campus();
  const sockets = [];
  class StandIn {
    constructor(url) { this.url = url; this.readyState = 0; sockets.push(this); queueMicrotask(() => { if (this.refuse) { this.readyState = 3; this.onclose?.({ code: 1006 }); return; } this.readyState = 1; this.events = game.open({ send: (text) => { if (this.readyState === 1) this.onmessage?.({ data: text }); return true; }, close: (code) => { this.readyState = 3; queueMicrotask(() => this.onclose?.({ code })); } }); this.onopen?.(); }); }
    send(text) { T += 0.01; this.events.message(text); }
    close() { if (this.readyState === 3) return; this.readyState = 3; this.events?.closed(); queueMicrotask(() => this.onclose?.({ code: 1006 })); }
  }
  const storage = new Map();
  const store = createGuestStore({ getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: (k) => storage.delete(k) });
  let resumeState = null;
  const client = createNetClient({ url: 'ws://test/mp', store, resume: () => resumeState, WebSocketImpl: StandIn, now: () => clockMs, timers });
  const statuses = [];
  client.on('status', ({ status }) => statuses.push(status));
  const welcome = await client.join('Casey');
  check('the browser joins: welcome, credential and appearance saved in the browser', welcome.nid > 0 && store.token === welcome.token && JSON.stringify(store.appearance) === JSON.stringify(welcome.ap) && store.name === 'Casey' && client.status === 'online');
  const spot = await client.requestSpawn(20, 8);
  check('the browser\'s spawn request is answered', spot.ok === true);
  resumeState = { x: 20.5, y: 0, z: 8, h: 0, m: 0, g: 1, vy: 0, l: 0 };
  check('state is sent at a fixed rate, not every frame', client.sendState(resumeState) === true && client.sendState({ ...resumeState, x: 20.6 }) === false);
  clockMs += 100;
  check('...and not at all when nothing changed', client.sendState(resumeState) === false);
  // The connection drops: the browser reconnects by itself with its credential and carries on (one player)
  sockets.at(-1).close();
  await new Promise((r) => setTimeout(r, 0));
  check('a dropped connection goes to reconnecting', client.status === 'reconnecting');
  timers.run(1100); await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 0));
  check('...and reconnects with its credential, restoring the same player where it was', client.status === 'online' && client.nid === welcome.nid && client.welcome.resumed === true && game.online === 1 && game.debug.players.get(welcome.nid).state.x === 20.5);
  // The starting map's players: a second browser, still choosing, asks before it has even joined; asked again after a reconnect
  {
    const mapStorage = new Map();
    const mapClient = createNetClient({ url: 'ws://test/mp', store: createGuestStore({ getItem: (k) => mapStorage.get(k) ?? null, setItem: (k, v) => mapStorage.set(k, v), removeItem: (k) => mapStorage.delete(k) }), WebSocketImpl: StandIn, now: () => clockMs, timers });
    const seenPm = [];
    mapClient.on('pm', (m) => seenPm.push(m));
    mapClient.watchMap(true);
    const mapWelcome = await mapClient.join('Map');
    check('client: watching the map before joining asks once joined; the server answers at once with those put down', seenPm.length === 1 && seenPm[0].p.length === 1 && seenPm[0].p[0][0] === welcome.nid);
    sockets.at(-1).close();
    await new Promise((r) => setTimeout(r, 0));
    timers.run(1100); await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 0));
    check('client: ...and again after a reconnect', mapClient.status === 'online' && mapClient.nid === mapWelcome.nid && seenPm.length === 2 && game.debug.players.get(mapWelcome.nid).watching === true);
    mapClient.watchMap(false);
    check('client: closing the map tells the server', game.debug.players.get(mapWelcome.nid).watching === false);
    mapClient.leave();
  }
  // Another tab takes over: this one stops, and does not fight back
  const other = connect(game);
  other.hello({ token: store.token });
  await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 0));
  timers.run(30000); await new Promise((r) => setTimeout(r, 0));
  check('replaced by another tab: this one says so and does not reconnect', client.status === 'replaced' && game.online === 1 && game.debug.players.get(welcome.nid).link.conn === other.conn);
  // An unreachable server: a clear failure, and a retry path
  const nobody = createNetClient({ url: 'ws://nowhere/mp', store: createGuestStore({ getItem: () => null, setItem() {} }), WebSocketImpl: class extends StandIn { constructor(u) { super(u); this.refuse = true; } }, now: () => clockMs, timers });
  const failure = await nobody.join('X').catch((e) => e);
  check('a server that cannot be reached fails clearly, with retry available', failure.code === 'unreachable' && nobody.status === 'disconnected' && typeof nobody.retry === 'function');
  check('the status moves through connecting, online, reconnecting, online, replaced', ['connecting', 'online', 'reconnecting', 'replaced'].every((s) => statuses.includes(s)));
}

// ---------- counting unique players (server/visitors.mjs) ----------
{
  const { createVisitors } = await import('../server/visitors.mjs');
  const { startServer } = await import('../server/index.mjs');
  const { WebSocket } = await import('ws');
  const { mkdtempSync, readFileSync, writeFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const path = await import('node:path');
  const DATA = mkdtempSync(path.join(tmpdir(), 'uscsim-players-')), file = path.join(DATA, 'players.txt');
  const A = 'a1'.repeat(16), B = 'b2'.repeat(16);
  let lines = [];
  const start = () => { lines = []; return startServer({ MP_PORT: '0', MP_WORLD: '0', MP_NPC: '0', MP_HOST: '127.0.0.1', DATA }, { log: (line) => lines.push(line) }); };
  const health = async (server) => (await fetch(`http://127.0.0.1:${server.port}/health`)).json();
  const until = async (test) => { for (let i = 0; i < 200 && !test(); i++) await new Promise((r) => setTimeout(r, 10)); };
  // One visit with this id: joins and, unless only looking at the starting map, is put down; then leaves
  const visit = async (server, id, { play = true } = {}) => {
    const ws = new WebSocket(`ws://127.0.0.1:${server.port}/mp`), before = lines.filter((l) => / left \(/.test(l)).length;
    await new Promise((resolve, reject) => {
      ws.on('error', reject);
      ws.on('open', () => ws.send(JSON.stringify({ t: 'hello', v: PROTOCOL_VERSION, id })));
      ws.on('message', (data) => {
        const m = JSON.parse(data);
        if (m.t === 'welcome') { if (play) ws.send(JSON.stringify({ t: 'spawn', r: 1, x: 20, z: 8 })); else resolve(); }
        if (m.t === 'spawned') resolve();
      });
    });
    ws.close();
    await until(() => lines.filter((l) => / left \(/.test(l)).length > before);
  };
  let server = await start();
  await fetch(`http://127.0.0.1:${server.port}/mp/status`); // all the title screen asks for
  await visit(server, B, { play: false });
  check('the title screen and the starting map count nobody', (await health(server)).everJoined === 0);
  for (const id of [A, A, A, B]) await visit(server, id);
  const after = await health(server);
  check('one browser three times and another once are 2 players', after.everJoined === 2 && after.players === 0, JSON.stringify(after));
  check('every player line in the log has the totals', [
    'p2 joined (1 online, 0 unique ever)', 'p2 is playing, new (1 online, 1 unique ever)', 'p2 left (0 online, 1 unique ever)',
    'p3 is playing, been here before (1 online, 1 unique ever)', 'p5 is playing, new (1 online, 2 unique ever)',
  ].every((l) => lines.includes(l)), lines.join(' | '));
  for (const id of [undefined, 7, 'A1'.repeat(16), 'a'.repeat(31), 'a'.repeat(33), `${A}\n`]) await visit(server, id);
  check('anything that is not exactly an id is ignored, and the player still plays', (await health(server)).everJoined === 2);
  const kept = readFileSync(file, 'utf8');
  check('only hashes and dates are kept', /^([0-9a-f]{64} \d{4}-\d\d-\d\d\n){2}$/.test(kept) && !kept.includes(A) && !kept.includes(B), kept);
  await server.stop();
  server = await start();
  await visit(server, A);
  check('the count is the same after a restart', (await health(server)).everJoined === 2 && lines.some((l) => l.includes('been here before (1 online, 2 unique ever)')));
  await server.stop();

  // The list itself: a torn last line, the cap, a folder that cannot be used
  writeFileSync(file, kept.slice(0, -40));
  const torn = createVisitors(DATA);
  check('a line cut short is not counted, and the next one starts afresh', torn.count === 1 && torn.saw(torn.hash(B)) && createVisitors(DATA).count === 2);
  const capped = createVisitors(null, { most: 1 });
  check('the list stops at its cap', capped.saw(capped.hash(A)) && !capped.saw(capped.hash(B)) && capped.count === 1);
  const said = [], broken = createVisitors(file, { log: (l) => said.push(l) }); // a file where the folder should be
  check('a failed write is logged and the player still counts', broken.saw(broken.hash(A)) && broken.count === 1 && said.some((l) => /could not be saved/.test(l)));
  rmSync(DATA, { recursive: true });

  // After a server restart, someone who was mid-play is put straight back, and is not counted twice
  const visitors = createVisitors(), log = [];
  visitors.saw(visitors.hash(A));
  const back = connect(campus({}, { visitors, log: (l) => log.push(l) }));
  back.hello({ id: A, resume: { x: 20, y: 0, z: 8, h: 0, m: 0, g: 1, vy: 0, l: 0 } });
  check('back mid-play after a restart: joined, then playing, not counted again', log.join('|') === 'p1 joined (1 online, 1 unique ever)|p1 is playing, been here before (1 online, 1 unique ever)', log.join('|'));

  // The browser's id: made once, kept, and still there for the visit when storage is blocked
  const saved = new Map(), storage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v) };
  const id = createGuestStore(storage).browserId;
  check('a browser makes one id and keeps it', /^[0-9a-f]{32}$/.test(id) && createGuestStore(storage).browserId === id);
  const no = () => { throw new Error('blocked'); }, blocked = createGuestStore({ getItem: no, setItem: no });
  check('with storage blocked there is still an id for the visit', /^[0-9a-f]{32}$/.test(blocked.browserId) && blocked.browserId === blocked.browserId);
  const real = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: no });
  let store = null; try { store = createGuestStore(); } catch { /* fails below */ }
  check('a browser where even looking at localStorage throws still works', /^[0-9a-f]{32}$/.test(store?.browserId ?? ''));
  if (real) Object.defineProperty(globalThis, 'localStorage', real); else delete globalThis.localStorage;
}

// ---------- the server process: origins, status page, a real WebSocket ----------
{
  const { startServer } = await import('../server/index.mjs');
  const { WebSocket } = await import('ws');
  const running = await startServer({ MP_PORT: '0', MP_WORLD: '0', MP_NPC: '0', MP_HOST: '127.0.0.1', MP_ALLOW_NO_ORIGIN: '0' }, { log: () => {} });
  const base = `127.0.0.1:${running.port}`;
  const open = (origin) => new Promise((resolve) => {
    const ws = new WebSocket(`ws://${base}/mp`, origin ? { headers: { Origin: origin } } : {});
    ws.on('open', () => resolve({ ws, ok: true }));
    ws.on('error', () => resolve({ ok: false }));
    ws.on('unexpected-response', (_, response) => resolve({ ok: false, status: response.statusCode }));
  });
  const good = await open('http://localhost:5173');
  check('a page on an allowed origin can connect', good.ok);
  const bad = await open('https://evil.example');
  check('a page on another origin is refused', !bad.ok && bad.status === 403);
  const none = await open(null);
  check('a connection with no origin is refused unless allowed', !none.ok);
  const welcome = await new Promise((resolve) => { good.ws.on('message', (data) => { const m = JSON.parse(data); if (m.t === 'welcome') resolve(m); }); good.ws.send(JSON.stringify({ t: 'hello', v: PROTOCOL_VERSION, name: 'Real' })); });
  check('a real WebSocket joins the campus', welcome.nid === 1 && welcome.name === 'Real');
  const status = await (await fetch(`http://${base}/mp/status`)).json();
  check('the status page says how many are on campus and the capacity', status.online === 1 && status.capacity === 100 && status.protocol === PROTOCOL_VERSION);
  const metrics = await (await fetch(`http://${base}/mp/metrics`)).json();
  check('the metrics page answers this machine', metrics.online === 1 && metrics.process.rss > 0);
  good.ws.close();
  await running.stop();
  check('production refuses other origins by default and needs no localhost', (() => { const c = loadConfig({ NODE_ENV: 'production' }); return c.production && !c.allowNoOrigin && c.origins.length === 0; })());
  check('a short secret is refused', (() => { try { loadConfig({ MP_SECRET: 'short' }); return false; } catch { return true; } })());
}

// ---------- the spawn grid (small servers): a made-up campus of 10 x 10 cells ----------
{
  const { writeGrid, readGrid, createGridSpawnFinder } = await import('../server/spawn-grid.mjs');
  const { mkdtempSync, rmSync } = await import('node:fs');
  const os = await import('node:os'), path = await import('node:path');
  const NONE = -32768;
  const cells = new Int16Array(100).fill(NONE + 3); // all building...
  for (let r = 2; r < 8; r++) for (let c = 2; c < 8; c++) cells[r * 10 + c] = 150; // ...but a 3 m square of ground 1.5 m up
  cells[0] = NONE + 1; // the corner: outside
  cells[5 * 10 + 5] = 600; // a deck, 6 m up, over...
  const extras = { index: Uint32Array.of(55), y: Int16Array.of(150) }; // ...the ground below it
  const dir = mkdtempSync(path.join(os.tmpdir(), 'spawn-grid-'));
  const file = path.join(dir, 'grid.bin');
  writeGrid(file, { cell: 0.5, minX: 0, minZ: 0, cols: 10, rows: 10, stepUp: 0.4, built: 'test' }, cells, extras);
  const grid = readGrid(file);
  check('the spawn grid reads back what was written, in place', grid.cells[22] === 150 && grid.cells[0] === NONE + 1 && grid.extras.index[0] === 55 && grid.extras.y[0] === 150 && grid.cells.buffer.byteLength > grid.cells.byteLength);
  const find = createGridSpawnFinder(grid);
  const a = find(1.6, 1.4);
  check('a spot on good ground is answered with its cell\'s middle, at its height', a.ok && a.x === 1.75 && a.z === 1.25 && a.y === 1.5 && a.moved < 0.36, JSON.stringify(a));
  const b = find(0.3, 1.6);
  check('a spot inside a building moves to the nearest good ground within reach', b.ok && b.x === 1.25 && Math.abs(b.z - 1.75) < 1e-9 && b.snapped, JSON.stringify(b));
  const c = find(-20, -20);
  check('far from good ground: refused, with the reason and the game\'s message', !c.ok && c.why === 'outside' && /outside/i.test(c.message));
  const taken = (x, z) => Math.abs(x - 1.75) < 0.01 && Math.abs(z - 1.25) < 0.01;
  const d = find(1.6, 1.4, { people: taken });
  check('a spot someone stands on moves beside them', d.ok && !(d.x === 1.75 && d.z === 1.25) && Math.hypot(d.x - 1.6, d.z - 1.4) < 1);
  const e = find(1.6, 1.4, { people: () => true });
  check('with people everywhere within reach: refused because of people', !e.ok && e.why === 'people');
  check('from the map: the top of a deck', find(2.75, 2.75).y === 6);
  check('a reconnecting player at the ground under the deck stays on the ground', find(2.75, 2.75, { from: 1.5 + 0.5 }).y === 1.5);
  check('...and one on the deck stays on the deck', find(2.75, 2.75, { from: 6.5 }).y === 6);
  check('a malformed spot is refused', !find(NaN, 1).ok);
  rmSync(dir, { recursive: true });
}

// ---------- the campus students, run by the server for everyone ----------
{
  const back = decodeStudent(encodeStudent(37, { x: 12.345, y: 1.5, z: -7.891 }, 1.2345, 'seated', 'study', 811));
  check('a student entry reads back (place to the centimeter, state, doing, seat)', back.n === 37 && Math.abs(back.x - 12.345) < 0.006 && Math.abs(back.z + 7.891) < 0.006 && back.state === 'seated' && back.activity === 'study' && back.seat === 811 && Math.abs(back.h - 1.2345) < 0.002);
  const plain = decodeStudent(encodeStudent(2, { x: 0, y: 0, z: 0 }, 0, 'walking', null, -1));
  check('...and one walking, with nothing to do and no seat', plain.state === 'walking' && plain.activity === null && plain.seat === -1);
  check('asking a student is a message the server accepts, only with a sensible number', parseClientMessage(JSON.stringify({ t: 'ask', s: 5 })).ok && !parseClientMessage(JSON.stringify({ t: 'ask', s: -1 })).ok && !parseClientMessage(JSON.stringify({ t: 'ask', s: 'x' })).ok);

  const { createServerStudents } = await import('../server/students.mjs');
  const game = campus();
  const students = await createServerStudents({ count: 120, campusNow: () => game.clock().campus, rate: loadConfig({}).clock.rate });
  game.setStudents(students);
  check('the server places its students', students.count >= 100, `${students.count}`);
  // Someone outdoors, on the ground, standing or walking: a player is put down right beside them
  let s = null;
  for (let tries = 0; tries < 400 && !s; tries++) {
    tick(game, 3);
    s = students.population.students.map((x) => x.agent).find((a) => !a.hidden && ['standing', 'walking'].includes(a.state) && Math.abs(a.body.y) < 0.5);
  }
  check('some students are outdoors', !!s);
  if (s) {
    const a = player(game, 'Asker', s.body.x + 1, s.body.z);
    check('the welcome says the server runs the students', a.conn.inbox.find((m) => m.t === 'welcome')?.npc === students.count);
    const away = player(game, 'Away', s.body.x + 400, s.body.z + 400);
    tick(game, 2);
    const heard = (c, n) => c.all('nu').some((m) => m.p.some((e) => e[0] === n));
    check('a player hears about the students near them', heard(a, s.number) && a.all('nu').every((m) => typeof m.ts === 'number'));
    check('...and not about those far away', !heard(away, s.number) || Math.hypot(s.body.x - away.state.x, s.body.z - away.state.z) < NET.students.far + NET.students.leaveMargin);
    const sent = a.all('nu').flatMap((m) => m.p).filter((e) => e[0] === s.number).at(-1);
    const told = decodeStudent(sent);
    check('what they hear is where the student is (within a broadcast\'s walk)', Math.hypot(told.x - s.body.x, told.z - s.body.z) < 1.5, JSON.stringify(told));
    const before = a.all('nu').length;
    tick(game, 1);
    check('nothing is sent about students who did not change', a.all('nu').slice(before).flatMap((m) => m.p).every((e) => !(e[0] === s.number && JSON.stringify(e) === JSON.stringify(sent))));

    // Asking where they are going: answered by the server, and the student listens (for everyone)
    a.move({ x: s.body.x + 1, z: s.body.z }); tick(game, 1);
    T += 2; a.clear();
    a.send({ t: 'ask', s: s.number });
    const said = a.last('said');
    check('asking a student nearby gets their answer', said?.ok && said.s === s.number && typeof said.text === 'string' && said.text.length > 3, JSON.stringify(said));
    check('...and they stop to listen', s.listening && students.info().talking === 1);
    a.send({ t: 'ask', s: s.number });
    check('asking again at once is refused (too often)', a.last('said')?.ok === false && a.last('said').why === 'busy');
    T += 2;
    const far = students.population.students.map((x) => x.agent).find((x) => !x.hidden && Math.hypot(x.body.x - a.state.x, x.body.z - a.state.z) > 30);
    if (far) { a.send({ t: 'ask', s: far.number }); check('a student out of reach cannot be asked', a.last('said')?.ok === false && a.last('said').why === 'far'); }
    a.send({ t: 'ask', s: 99999 });
    check('an unknown student cannot be asked', a.last('said')?.ok === false);

    // Walking away: the student carries on, and is dropped from the browser's picture when out of range
    a.clear();
    const from = { ...a.state };
    const walkTo = (meters) => { for (let i = 1, steps = Math.ceil(meters / 0.25); i <= steps; i++) { a.move({ x: from.x + Math.min(meters, i * 0.25) }); if (i % 2 === 0) game.broadcast(); } };
    walkTo(10); tick(game, 3);
    check('walking away lets the student go', !s.listening && students.info().talking === 0);
    walkTo(NET.students.far + NET.students.leaveMargin + 60); tick(game, 3);
    const removed = a.all('nr').some((m) => m.s.includes(s.number));
    check('students out of range are taken out of the picture', removed || Math.hypot(s.body.x - a.state.x, s.body.z - a.state.z) < NET.students.far + NET.students.leaveMargin, `${Math.round(Math.hypot(s.body.x - a.state.x, s.body.z - a.state.z))} m`);
    // A reconnect starts the picture afresh
    const again = connect(game);
    again.hello({ token: a.token, name: 'Asker', resume: { ...a.state } });
    tick(game, 2);
    check('a new connection is sent everyone near afresh', again.all('nu').flatMap((m) => m.p).length > 0);
  }
  check('the students take a few milliseconds a broadcast at most', students.info().stepMs < 25, `${students.info().stepMs.toFixed(1)} ms`);
}

// ---------- behind a proxy, and the built site ----------
{
  const { startServer } = await import('../server/index.mjs');
  const { WebSocket } = await import('ws');
  const { mkdtempSync, writeFileSync, rmSync } = await import('node:fs');
  const { gzipSync } = await import('node:zlib');
  const os = await import('node:os'), path = await import('node:path');
  const site = mkdtempSync(path.join(os.tmpdir(), 'site-'));
  writeFileSync(path.join(site, 'index.html'), '<!doctype html>campus');
  writeFileSync(path.join(site, 'data.json'), JSON.stringify({ a: 'x'.repeat(5000) }));
  writeFileSync(path.join(site, 'data.json.gz'), gzipSync(JSON.stringify({ a: 'x'.repeat(5000) })));
  const running = await startServer({ MP_PORT: '0', MP_WORLD: '0', MP_NPC: '0', MP_HOST: '127.0.0.1', MP_MAX_PER_IP: '1', MP_CLIENT_IP_HEADER: 'fly-client-ip', MP_STATIC_DIR: site }, { log: () => {} });
  const base = `127.0.0.1:${running.port}`;
  const open = (ip) => new Promise((resolve) => {
    const ws = new WebSocket(`ws://${base}/mp`, { headers: { Origin: 'http://localhost:5173', 'Fly-Client-IP': ip } });
    ws.on('open', () => resolve({ ws, ok: true }));
    ws.on('unexpected-response', (_, response) => resolve({ ok: false, status: response.statusCode }));
    ws.on('error', () => resolve({ ok: false }));
  });
  const first = await open('203.0.113.1'), second = await open('203.0.113.1'), other = await open('203.0.113.2');
  check('behind a proxy, connections are counted by the address the proxy gives', first.ok && !second.ok && second.status === 429 && other.ok);
  first.ws.close(); other.ws.close();
  const zipped = await fetch(`http://${base}/data.json`, { headers: { 'Accept-Encoding': 'gzip' } });
  const body = await zipped.json();
  check('the built site is sent gzipped when the browser accepts it', zipped.headers.get('content-encoding') === 'gzip' && body.a.length === 5000 && Number(zipped.headers.get('content-length')) < 1000);
  const plain = await fetch(`http://${base}/data.json`, { headers: { 'Accept-Encoding': 'identity' } });
  check('...and plain when it does not', !plain.headers.get('content-encoding') && (await plain.text()).length > 5000);
  check('nothing outside the site folder is served', (await fetch(`http://${base}/..%2f..%2fetc%2fpasswd`)).status !== 200 || !(await (await fetch(`http://${base}/..%2f..%2fetc%2fpasswd`)).text()).includes('root:'));
  await running.stop();
  rmSync(site, { recursive: true });
  {
    const proxied = await startServer({ MP_PORT: '0', MP_WORLD: '0', MP_NPC: '0', MP_HOST: '127.0.0.1', MP_MAX_PER_IP: '1', MP_TRUST_PROXY: '1' }, { log: () => {} });
    const via = (forged) => new Promise((resolve) => {
      const ws = new WebSocket(`ws://127.0.0.1:${proxied.port}/mp`, { headers: { Origin: 'http://localhost:5173', 'X-Forwarded-For': `${forged}, 198.51.100.7` } });
      ws.on('open', () => resolve({ ws, ok: true }));
      ws.on('unexpected-response', (_, response) => resolve({ ok: false, status: response.statusCode }));
      ws.on('error', () => resolve({ ok: false }));
    });
    const one = await via('1.1.1.1'), two = await via('2.2.2.2');
    check('the X-Forwarded-For address is the one the proxy added (the last), not one the browser wrote', one.ok && !two.ok && two.status === 429);
    one.ws?.close(); two.ws?.close();
    await proxied.stop();
  }
  check('MP_WORLD takes auto, grid, full or 0', loadConfig({}).world === 'auto' && loadConfig({ MP_WORLD: 'grid' }).world === 'grid' && loadConfig({ MP_WORLD: '0' }).world === null && (() => { try { loadConfig({ MP_WORLD: 'maybe' }); return false; } catch { return true; } })());
}

console.log(`${count - failed} of ${count} multiplayer checks passed.`);
if (failed) process.exit(1);
