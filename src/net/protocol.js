// The multiplayer network protocol, version NET.protocol. Shared by the
// browser and the server; no drawing, no sockets. Every message is one JSON
// object with a type in `t`. Player movement is sent as short arrays of
// whole numbers (centimeters, milliradians) to keep messages small.
//
// Browser -> server
//   hello   { t, v, token?, id?, name?, ap?, resume? }   first message on every connection
//              token: the reconnect credential the server issued before (proves the guest identity)
//              id: this browser's random id, for counting players (identity.js); anything else is ignored
//              ap: the appearance saved in this browser ({ v, record }); the server checks it
//              resume: a state (as in st) when reconnecting mid-play, to carry on where the player was
//   spawn   { t, r, x, z, h? }        put me down here (chosen on the starting map); r: request number
//   st      { t, q, x, y, z, h, m, g, vy, l, sc?, ack? }   my state, at NET.sendRate while it changes
//              q: sequence; h: facing (radians); m: MODE; g: on the ground (0/1); vy: upward speed;
//              l: scooter lean; sc: my scooter [x, y, z, heading], 0 for none, absent when unchanged;
//              ack: the newest correction applied
//   newap   { t }                     give me a new appearance
//   ping    { t, c }                  heartbeat; c: browser time (ms)
//   ask     { t, s }                  ask campus student number s where they are going (they must be within reach)
//   map     { t, on }                 on: 1 while the starting map is open (send me pm), 0 once it closes
//   say     { t, x }                  a chat message, x: the id of a preset one (chat-messages.js; only to a server whose chat is on)
//   block   { t, w: [pid], on }       on: 1 send me nothing more of these players (not even that they are there), 0 do again
//   bye     { t }                     leaving (page closed)
//
// Server -> browser
//   welcome { t, v, nid, token, name, ap, rev, why, clock, capacity, online, resumed, state?, sc?, npc, chat, chatKept?, badName? }
//              chat: on, frozen or off. chatKept: messages are kept. badName: true when the name asked for was refused
//              npc: how many campus students the server runs (0: none; the browser then runs its own)
//   full    { t, capacity }           the campus is full (then closed with CLOSE.full)
//   err     { t, code, msg }          a refused message, or why the connection is closing
//   spawned { t, r, ok, x, y, z, h, why?, msg? }
//   add     { t, p: [{ n, p, name, rev, ap?, s, k }] }   players now in range: p (pid) is the same on every visit, for
//              muting and blocking, and says nothing about who they are; ap only when not already known at this rev
//   rm      { t, n: [nid], why }      players out of range ('range') or gone ('left')
//   u       { t, ts, p: [entry], k: [scooter] }       movement of players in range (only what changed)
//   ap      { t, n, ap, rev, why }    an appearance changed (also sent to its owner)
//   c       { t, id, x, y, z, h, m, sc, why }         correction: the server refused my movement (or part of a resume);
//              take exactly this state at once and carry on from it. m is only walk, ride, horse or drone (never a take-off,
//              landing or growing back); sc: my scooter [x, y, z, heading] (keep its height), or 0: I have none
//   pong    { t, c, s }               s: server time (ms)
//   count   { t, online, capacity }
//   nu      { t, ts, p: [student] }   campus students in range: new ones and those that changed (only what changed)
//   nr      { t, s: [number] }        campus students out of range, or gone indoors
//   say     { t, n, p, x, heard? }   a chat message: n and p who (nid, pid), x the id of a preset one; the sender gets it
//              back too, with how many were sent it (server/chat.mjs)
//   unsaid  { t, why, msg }           my chat message was not sent, and why
//   chat    { t, state }              the owner changed chat for everyone: on, frozen (nobody can send) or off (gone)
//   said    { t, s, text, kind }      a student's answer to ask (or ok: false when they could not be asked)
//   pm      { t, p: [[nid, x, z]] }   for the starting map (only after map on, and only before being put down): every other
//              player on campus, in whole meters; at once, then about once a second while it changes. Only players
//              connected and put down (none still choosing, nobody disconnected, no campus students)
//
// Campus students (NPCs) are run once, on the server, so everyone sees the same ones: server/students.mjs.
import { NET } from './settings.js';

export const PROTOCOL_VERSION = NET.protocol;

// What a player is doing (st.m)
export const MODE = { walk: 0, ride: 1, droneUp: 2, drone: 3, droneDown: 4, droneVanish: 5, horse: 6 }; // horse: on Traveler (src/minigames/traveler/)
export const MODE_NAMES = ['walk', 'ride', 'drone-up', 'drone', 'drone-down', 'drone-vanish', 'horse'];
export const isDroneMode = (m) => m === MODE.droneUp || m === MODE.drone || m === MODE.droneDown;
// The modes a player may go to from each mode (the game's own order: Tab turns a walker or rider into a
// drone, which rises, flies, lands, and grows back into a walker; E gets on and off the scooter, and on and off Traveler)
const NEXT = [[0, 1, 2, 6], [1, 0, 2], [2, 3], [3, 4], [4, 5, 0], [5, 0, 1, 2], [6, 0, 2]];
export const canTransition = (from, to) => !!NEXT[from]?.includes(to);

// WebSocket close codes the browser acts on
export const CLOSE = {
  shutdown: 1001, // the server is restarting: reconnect
  tooBig: 1009, // a message over the size limit
  protocol: 4000, // a different protocol version: reload the page
  full: 4001, // at capacity: try again later
  replaced: 4002, // the same guest connected again (another tab, or a reload): do not reconnect
  kicked: 4003, // too many refused messages
  stale: 4004, // no heartbeat
  hello: 4005, // no valid hello in time
};

export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const cm = (v) => Math.round(v * 100);
const mrad = (a) => Math.round(wrapAngle(a) * 1000);

// ---------- movement entries ----------
// A player's state as the server sends it: [nid, x, y, z, h, m, g, vy, age, l]
// (centimeters, milliradians, cm/s; age: milliseconds between the server accepting it and this message)
export function encodeEntry(nid, s, age = 0) {
  return [nid, cm(s.x), cm(s.y), cm(s.z), mrad(s.h), s.m, s.g ? 1 : 0, cm(s.vy ?? 0), Math.max(0, Math.round(age)), mrad(s.l ?? 0)];
}
export function decodeEntry(e, out = {}) {
  out.n = e[0]; out.x = e[1] / 100; out.y = e[2] / 100; out.z = e[3] / 100; out.h = e[4] / 1000;
  out.m = e[5]; out.g = e[6] === 1; out.vy = e[7] / 100; out.age = e[8]; out.l = (e[9] ?? 0) / 1000;
  return out;
}
// A player's scooter: [nid, 0] none, [nid, 1, x, y, z, heading]
export const encodeScooter = (nid, sc) => (sc ? [nid, 1, cm(sc.x), cm(sc.y), cm(sc.z), mrad(sc.h)] : [nid, 0]);
export const decodeScooter = (e) => (e[1] === 1 ? { x: e[2] / 100, y: e[3] / 100, z: e[4] / 100, h: e[5] / 1000 } : null);

// ---------- campus students ----------
// What a student is doing, as numbers (agent.js states, schedule activities); anything else reads as the first
export const STUDENT_STATES = ['standing', 'walking', 'seated', 'sitting', 'rising', 'leaving', 'blocked', 'resting', 'stumbling', 'idle', 'inside', 'gone'];
export const STUDENT_ACTIVITIES = [null, 'sit', 'sit-phone', 'study', 'eat', 'phone', 'stand', 'inside'];
// A student as the server sends it: [number, x, y, z, heading, state + 16 x activity, seat + 1 (0: no seat)]
// (centimeters, milliradians; seat: the index in furnitureSeats())
export function encodeStudent(n, body, heading, state, activity, seat) {
  const code = Math.max(0, STUDENT_STATES.indexOf(state)) + 16 * Math.max(0, STUDENT_ACTIVITIES.indexOf(activity ?? null));
  return [n, cm(body.x), cm(body.y), cm(body.z), mrad(heading), code, seat + 1];
}
export function decodeStudent(e, out = {}) {
  out.n = e[0]; out.x = e[1] / 100; out.y = e[2] / 100; out.z = e[3] / 100; out.h = e[4] / 1000;
  out.state = STUDENT_STATES[e[5] % 16] ?? 'standing'; out.activity = STUDENT_ACTIVITIES[Math.floor(e[5] / 16)] ?? null;
  out.seat = (e[6] ?? 0) - 1;
  return out;
}

// ---------- display names ----------
// Letters, marks and digits of any script, spaces, and - _ . ' only; control and formatting characters
// are removed. -> the cleaned name, or null when nothing usable is left
export function cleanName(raw, length = NET.limits.nameLength) {
  if (typeof raw !== 'string') return null;
  const text = raw.normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} \-_.']/gu, '').replace(/\s+/g, ' ').trim();
  const name = [...text].slice(0, length).join('').trim();
  return name || null;
}

// ---------- checking what a browser sent ----------
const finite = (v) => typeof v === 'number' && Number.isFinite(v);
const coordinate = (v) => finite(v) && Math.abs(v) < 1e5;
const integer = (v, max = 2 ** 31) => Number.isInteger(v) && v >= 0 && v < max;
const TOKEN = /^[A-Za-z0-9._-]{1,200}$/;
const PID = /^[A-Za-z0-9_-]{12}$/;
const OTHERS = ['n', 'nid', 'id', 'target', 'player', 'owner']; // a field naming a player: only ever the sender's own

// A state (st, or hello's resume) with every number checked. -> the state, or null
function readState(m) {
  if (!m || typeof m !== 'object') return null;
  if (![m.x, m.y, m.z].every(coordinate) || !finite(m.h) || !integer(m.m, MODE_NAMES.length)) return null;
  if (m.g !== 0 && m.g !== 1 && m.g !== true && m.g !== false) return null;
  const vy = m.vy ?? 0, l = m.l ?? 0;
  if (!finite(vy) || Math.abs(vy) > 1000 || !finite(l) || Math.abs(l) > 10) return null;
  const state = { x: m.x, y: m.y, z: m.z, h: wrapAngle(m.h), m: m.m, g: m.g === 1 || m.g === true, vy, l };
  if (m.sc !== undefined) {
    if (m.sc === 0 || m.sc === null) state.sc = null;
    else if (Array.isArray(m.sc) && m.sc.length === 4 && m.sc.every(coordinate)) state.sc = { x: m.sc[0], y: m.sc[1], z: m.sc[2], h: wrapAngle(m.sc[3]) };
    else return null;
  }
  return state;
}

// text: one message as received (string). -> { ok: true, msg } with only known fields, numbers checked,
// or { ok: false, error } ('too-big', 'malformed', 'unknown-type', 'invalid'). A message naming another
// player comes back with msg.claims set to that value: the server compares it with the sender.
export function parseClientMessage(text, maxBytes = NET.limits.maxMessageBytes) {
  if (typeof text !== 'string') return { ok: false, error: 'malformed' };
  if (text.length > maxBytes) return { ok: false, error: 'too-big' };
  let m;
  try { m = JSON.parse(text); } catch { return { ok: false, error: 'malformed' }; }
  if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.t !== 'string') return { ok: false, error: 'malformed' };
  const claims = OTHERS.find((key) => key in m);
  const out = claims ? { claims: m[claims] } : {};
  switch (m.t) {
    case 'hello': {
      if (!integer(m.v, 1000)) return { ok: false, error: 'invalid' };
      if (m.token !== undefined && m.token !== null && !(typeof m.token === 'string' && TOKEN.test(m.token))) return { ok: false, error: 'invalid' };
      if (m.name !== undefined && typeof m.name !== 'string') return { ok: false, error: 'invalid' };
      if (m.ap !== undefined && m.ap !== null && (typeof m.ap !== 'object' || Array.isArray(m.ap))) return { ok: false, error: 'invalid' };
      let resume = null;
      if (m.resume !== undefined && m.resume !== null) { resume = readState(m.resume); if (!resume) return { ok: false, error: 'invalid' }; }
      return { ok: true, msg: { ...out, t: 'hello', v: m.v, token: m.token ?? null, id: typeof m.id === 'string' ? m.id : null, name: m.name ?? null, ap: m.ap ?? null, resume } };
    }
    case 'st': {
      const state = readState(m);
      if (!state || !integer(m.q)) return { ok: false, error: 'invalid' };
      if (m.ack !== undefined && !integer(m.ack)) return { ok: false, error: 'invalid' };
      return { ok: true, msg: { ...out, t: 'st', q: m.q, ack: m.ack ?? 0, state } };
    }
    case 'spawn':
      if (!coordinate(m.x) || !coordinate(m.z) || !integer(m.r) || (m.h !== undefined && !finite(m.h))) return { ok: false, error: 'invalid' };
      return { ok: true, msg: { ...out, t: 'spawn', r: m.r, x: m.x, z: m.z, h: m.h ?? null } };
    case 'newap': return { ok: true, msg: { ...out, t: 'newap' } };
    case 'ask':
      if (!integer(m.s, 100000)) return { ok: false, error: 'invalid' };
      return { ok: true, msg: { ...out, t: 'ask', s: m.s } };
    case 'ping':
      if (!finite(m.c)) return { ok: false, error: 'invalid' };
      return { ok: true, msg: { ...out, t: 'ping', c: m.c } };
    case 'map':
      if (m.on !== 0 && m.on !== 1 && m.on !== true && m.on !== false) return { ok: false, error: 'invalid' };
      return { ok: true, msg: { ...out, t: 'map', on: m.on === 1 || m.on === true } };
    case 'in': // the building the player is in (its record id), or null
      if (m.b !== null && !(typeof m.b === 'string' && /^[\w/ .-]{1,40}$/.test(m.b))) return { ok: false, error: 'invalid' };
      return { ok: true, msg: { ...out, t: 'in', b: m.b } };
    case 'say':
      if (typeof m.x !== 'string' || !/^[a-z0-9-]{1,24}$/.test(m.x)) return { ok: false, error: 'invalid' };
      return { ok: true, msg: { ...out, t: 'say', x: m.x } };
    case 'block':
      if (!Array.isArray(m.w) || !m.w.length || m.w.length > 100 || !m.w.every((p) => typeof p === 'string' && PID.test(p)) || ![0, 1, true, false].includes(m.on)) return { ok: false, error: 'invalid' };
      return { ok: true, msg: { ...out, t: 'block', w: m.w, on: m.on === 1 || m.on === true } };
    case 'bye': return { ok: true, msg: { ...out, t: 'bye' } };
    default: return { ok: false, error: 'unknown-type' };
  }
}
