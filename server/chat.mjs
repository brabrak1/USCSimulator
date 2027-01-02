// Chat between players standing near each other. Nobody types: a player picks one
// of the preset messages (src/net/chat-messages.js) and only its id arrives here.
// Anything else is refused. It goes to the players within NET.chat.range meters in
// the same building (or all outdoors), less those who have blocked the sender.
//
// Every message is kept in the DATA folder (on Fly.io the volume, which outlives
// restarts and deploys), and players are told so: chat-log/2027-01-01.jsonl, one
// file a day (UTC), one line a message, with the time, the player's public id and
// name, and how many were sent it; never an address or a credential. The oldest
// days go only past NET.chat.logBytes in all. Without a DATA folder nothing is kept.
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chatText } from '../src/net/chat-messages.js';

const SHUT = { frozen: 'Chat is frozen right now.', off: 'Chat is switched off right now.' };
const STATES = ['on', 'frozen', 'off'];

// settings: config.chat. send(player, message); players(): everyone connected
export function createChat({ settings, dir = null, now, wallNow, send, players, log = () => {} }) {
  const stateFile = dir ? path.join(dir, 'chat-state') : null;
  let state = settings.enabled ? 'on' : 'off';
  if (settings.enabled && stateFile && existsSync(stateFile)) {
    // A state that cannot be read is taken as off: a nuked chat never comes back by accident
    try { const saved = readFileSync(stateFile, 'utf8').trim(); state = STATES.includes(saved) ? saved : 'off'; } catch { state = 'off'; }
  }
  const lastAt = new Map(); // guest -> when they last said something (by guest, so reconnecting does not clear it)
  const stats = { said: 0, refused: 0 };

  // ---------- the log ----------
  const logDir = dir ? path.join(dir, 'chat-log') : null, DAY = /^\d{4}-\d\d-\d\d$/;
  let unsaved = []; // [{ day, line }] written together once a second (flush)
  function keep(player, text, heard) {
    if (!logDir) return;
    const at = new Date(wallNow()).toISOString();
    unsaved.push({ day: at.slice(0, 10), line: `${JSON.stringify({ at, player: player.pid, name: player.name, text, heard })}\n` });
  }
  const days = () => { try { return readdirSync(logDir).filter((f) => f.endsWith('.jsonl') && DAY.test(f.slice(0, -6))).map((f) => f.slice(0, -6)).sort(); } catch { return []; } };
  let complained = false;
  function flush() {
    if (!unsaved.length) return;
    try {
      mkdirSync(logDir, { recursive: true });
      while (unsaved.length) { // (a day at a time: a second can straddle midnight)
        const day = unsaved[0].day, lines = unsaved.filter((u) => u.day === day), file = path.join(logDir, `${day}.jsonl`), fresh = !existsSync(file);
        appendFileSync(file, lines.map((u) => u.line).join(''));
        unsaved = unsaved.filter((u) => u.day !== day);
        if (fresh) makeRoom();
      }
      complained = false;
    } catch (error) {
      if (!complained) log(`ERROR: the chat log could not be saved (${error.message}); trying again`);
      complained = true;
      unsaved = unsaved.slice(-20000); // kept for the next try, within reason
    }
  }
  // Checked when a day begins, so the log can never fill the disk the player count is on
  function makeRoom() {
    const files = days().map((day) => { const file = path.join(logDir, `${day}.jsonl`); return { day, file, size: statSync(file).size }; });
    let total = files.reduce((sum, f) => sum + f.size, 0);
    while (total > settings.logBytes && files.length > 1) { const old = files.shift(); rmSync(old.file); total -= old.size; log(`the chat log of ${old.day} was deleted to make room`); }
  }

  const refuse = (player, why, msg) => { stats.refused++; send(player, { t: 'unsaid', why, msg }); };

  function hearers(player) {
    const out = [], from = player.state;
    for (const p of players()) {
      if (p === player || !p.spawned || !p.state || p.indoors !== player.indoors || p.blocked.has(player.pid)) continue;
      if (Math.hypot(p.state.x - from.x, p.state.y - from.y, p.state.z - from.z) <= settings.range) out.push(p);
    }
    return out;
  }

  function say(player, id) {
    if (state !== 'on') { refuse(player, state, SHUT[state]); return; }
    if (!player.spawned) return;
    const text = chatText(id), at = now();
    if (text === null) { refuse(player, 'unknown', 'That message isn’t available. Reload the page to get the current ones.'); return; }
    if (at - (lastAt.get(player.guest) ?? -Infinity) < settings.every) { refuse(player, 'busy', 'One moment between messages, please.'); return; }
    lastAt.set(player.guest, at);
    const heard = hearers(player), message = { t: 'say', n: player.nid, p: player.pid, x: id };
    stats.said++;
    keep(player, text, heard.length);
    send(player, { ...message, heard: heard.length });
    for (const p of heard) send(p, message);
  }

  // The owner's controls, remembered over restarts: 'on'; 'frozen' (nobody can send); or 'off'
  // (gone from every screen). -> the state now (always off when the server was not started with chat)
  function setState(next) {
    if (!settings.enabled || !STATES.includes(next)) return state;
    if (stateFile) {
      try { mkdirSync(dir, { recursive: true }); writeFileSync(stateFile, next); } catch (error) { log(`ERROR: the chat state could not be saved (${error.message}); it will not last over a restart`); }
    }
    if (next !== state) {
      state = next;
      log(`chat is now ${state}`);
      for (const p of players()) send(p, { t: 'chat', state });
    }
    return state;
  }

  // Once a second
  function sweep() {
    flush();
    const at = now();
    for (const [guest, t] of lastAt) if (at - t > settings.every) lastAt.delete(guest);
  }

  return {
    say, setState, sweep, flush,
    keeps: !!logDir, days,
    // One day's log as text, a message a line, or null
    day(day) { flush(); try { return DAY.test(day) ? readFileSync(path.join(logDir, `${day}.jsonl`), 'utf8') : null; } catch { return null; } },
    get state() { return state; }, available: settings.enabled, stats };
}
