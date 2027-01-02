// Checks chat without a browser or a network: the preset messages, that nothing
// else can be sent, who gets a message, blocking a player, the owner's switch,
// the log, and the word filter on names (disguises caught, innocent words let
// through). Slurs here are in ROT13, as in name-filter.mjs.
// Run with: node scripts/check-chat.mjs   (part of npm run check)
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { hasSlur } from '../server/name-filter.mjs';
import { CHAT_GROUPS, chatText } from '../src/net/chat-messages.js';
import { createGame } from '../server/game.mjs';
import { loadConfig } from '../server/config.mjs';
import { startServer } from '../server/index.mjs';
import { parseClientMessage, PROTOCOL_VERSION, MODE } from '../src/net/protocol.js';
import { createPeople } from '../src/net/people.js';

let failed = 0, count = 0;
function check(name, ok, detail = '') { count++; if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); } }
const rot = (s) => s.replace(/[a-z]/gi, (c) => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode(((c.charCodeAt(0) - b + 13) % 26) + b); });
const N = rot('avttre'), A = rot('avttn'), F = rot('snttbg'), S = rot('fcvp'), G = rot('snt');
const caught = (t) => hasSlur(t);

// ---------- the preset messages ----------
{
  const all = CHAT_GROUPS.flatMap((g) => g.messages), ids = all.map(([id]) => id), texts = all.map(([, text]) => text);
  check('messages: every id is usable and no id or text is there twice', ids.every((id) => parseClientMessage(JSON.stringify({ t: 'say', x: id })).ok) && new Set(ids).size === ids.length && new Set(texts).size === texts.length);
  check('messages: every group fits the keys 1 to 9', CHAT_GROUPS.every((g) => g.name && g.messages.length >= 1 && g.messages.length <= 9));
  check('messages: short enough for a bubble, and clean', texts.every((t) => t.length >= 2 && t.length <= 40 && !hasSlur(t)));
  check('messages: anything else has no words', chatText('nope') === null && chatText('constructor') === null && chatText('Hi!') === null);
}
// ---------- the word filter, on names ----------
for (const word of [N, A, F, S, G, rot('xvxr'), rot('puvax'), rot('jrgonpx'), rot('ergneq'), rot('genaavrf'), rot('ornaref')]) {
  const ways = {
    plain: word, capitals: word.toUpperCase(), 'in a sentence': `you are a ${word} ok`, plural: `${word}s`, 'with marks': `${word}!!!`, 'with a number': `${word}123`,
    dotted: [...word].join('.'), dashed: [...word].join('-'), spaced: [...word].join(' '), 'spaced in a sentence': `such a ${[...word].join(' ')} lol`, underscores: [...word].join('_'),
    stretched: [...word].map((c) => c.repeat(3)).join(''), 'zero-width': [...word].join('\u200b'), 'full width': [...word].map((c) => String.fromCodePoint(c.charCodeAt(0) + 0xfee0)).join(''),
    accents: [...word].join('\u0301'), digits: word.replace(/i/g, '1').replace(/e/g, '3').replace(/a/g, '4').replace(/o/g, '0'), signs: word.replace(/i/g, '!').replace(/a/g, '@').replace(/s/g, '$'),
    cyrillic: word.replace(/a/g, 'а').replace(/e/g, 'е').replace(/o/g, 'о').replace(/i/g, 'і').replace(/c/g, 'с').replace(/p/g, 'р'), starred: word.replace(/[aeiou]/, '*'), slash: `hey/${word}/lol`,
  };
  for (const [way, text] of Object.entries(ways)) check(`filter: a slur ${way} is caught`, caught(text), rot(word));
}
for (const text of [`${N.slice(0, 3)} ${N.slice(3)}`, `x${N}x`, `my${A}`, `${F.slice(0, 3)} ${F.slice(3)}`, rot('urvy uvgyre'), rot('cbepu zbaxrl'), 'so 1488 lol']) check('filter: split, joined and coded ones are caught', caught(text), rot(text));
for (const text of ['I hate all Mexicans', 'k1ll all the jews', 'black people are animals', 'Asians should go back', 'go back to your country', 'white power']) check('filter: plain hate at a group is caught', caught(text), text);
const INNOCENT = ['I hate black coffee', 'black friday deals', 'go back to Leavey', 'Indian food tonight?', 'I love Mexican food', 'the chinese people next door are nice', 'white shirt', 'go back to the white building', 'I hate Mondays', 'asian american studies is great', 'kill the lights', 'hey where is Leavey', 'snigger snickers', 'Nigeria and Niger', 'raccoon tycoon cocoon', 'a fire retardant', 'my hair is wet back home', 'spice, spicy, auspicious', 'Nigel is here', 'this midterm is killing me', 'Scunthorpe', 'faggio? fagin', 'bean error', 'big german dogs', 'fanning germs', 'night night', 'Hi I am at Doheny, room 12!', 'Dick Van Dyke', 'kkkkk', 'Japan japanese', 'Pakistan', 'the kiosk', 'Fight On!!', 'a b c d e f g', 'I 2 4 u', 'meet @ 5:30 pm', 'chin up', 'chinks? no', 'got a flag, bag, and a tag', 'i n a minute', 'tongue', 'transit trans rights', 'I got $5 + 4', 'can I get 1 pic', 'this pic', 'yes pic please', 'boss pic', 'lol that is pic worthy', 'i see you', 'ok im by the fountain', 'retard'.slice(0, 5)];
for (const text of INNOCENT.filter((t) => t !== 'chinks? no')) check('filter: innocent text goes through', !caught(text), text);
for (const name of ['Brady', 'Tommy T', 'Christopher', 'Ana-Maria', "O'Neil", 'Guest 1234', 'Xavier', 'Coonan', 'Kike-lomo'.replace('-', ''), 'José', '小明', 'Анна', 'Papadopoulos', 'Nazim', 'Scraped']) check('filter: ordinary names go through', !hasSlur(name), name);
check('filter: and a few more that are not names', hasSlur(rot('Uvgyre')) && hasSlur(rot('k anmv k')));
{
  const started = performance.now();
  for (let i = 0; i < 200; i++) for (const t of [`${N.slice(0, 4)}`.repeat(30), 'g'.repeat(120), 'i '.repeat(60), '* '.repeat(60), `${'n'.repeat(60)}${'i'.repeat(59)}`]) caught(t);
  check('filter: no name can make it slow', (performance.now() - started) / 1000 < 2, `${((performance.now() - started) / 1000).toFixed(2)} ms a name`);
}
// ---------- a campus ----------
let T = 1000;
function campus(env = {}) { return createGame({ config: loadConfig({ MP_WORLD: '0', MP_CHAT: '1', ...env }), now: () => T, wallNow: () => T * 1000 }); }
function player(game, name, x, z, { token, id, ip = '1.1.1.1', spawn = true } = {}) {
  const conn = { inbox: [], ip, send(t) { conn.inbox.push(JSON.parse(t)); return true; }, close() {} };
  const events = game.open(conn);
  const c = { send: (m) => events.message(JSON.stringify(m)), last: (t) => conn.inbox.findLast((m) => m.t === t) ?? null, all: (t) => conn.inbox.filter((m) => m.t === t), clear() { conn.inbox.length = 0; }, drop: () => events.closed(),
    say(x, wait = 3) { T += wait; conn.inbox = conn.inbox.filter((m) => m.t !== 'unsaid'); c.send({ t: 'say', x }); return c.last('unsaid'); } };
  c.send({ t: 'hello', v: PROTOCOL_VERSION, name, token, id });
  c.welcome = c.last('welcome'); c.nid = c.welcome.nid;
  T += 1;
  if (spawn) c.send({ t: 'spawn', r: 1, x, z });
  return c;
}
const tick = (game, n = 5) => { for (let i = 0; i < n; i++) { T += 1 / 15; game.broadcast(); } };
{
  const game = campus(), a = player(game, 'Ann', 0, 0), b = player(game, 'Bob', 20, 0), far = player(game, 'Far', 60, 0), choosing = player(game, 'Map', 0, 0, { spawn: false });
  check('the welcome says there is chat', a.welcome.chat === 'on');
  a.say('hi');
  check('chat: someone near gets the message, with who said it', b.last('say')?.x === 'hi' && b.last('say').n === a.nid);
  check('...and the sender, with how many were sent it', a.last('say')?.heard === 1);
  check('...and nobody farther away or still on the starting map', !far.last('say') && !choosing.last('say'));
  b.send({ t: 'in', b: 'usc/THH' }); a.say('yes');
  check('chat: does not go through a building\'s walls', b.all('say').length === 1);
  a.send({ t: 'in', b: 'usc/THH' }); a.say('no');
  check('...but is heard in the same building', b.last('say').x === 'no');
  check('chat: too fast is refused', a.say('maybe', 0.5)?.why === 'busy' && b.last('say').x === 'no');
  a.drop();
  const again = player(game, 'Ann', 0, 0, { token: a.welcome.token });
  again.send({ t: 'in', b: 'usc/THH' }); again.say('bye');
  check('...and goes through a moment later, after a reconnect too', b.last('say').x === 'bye');
}
// Nobody can send words of their own
{
  const game = campus(), a = player(game, 'Ann', 0, 0), b = player(game, 'Bob', 5, 0);
  for (const x of ['hello', 'constructor', 'fight-on-2', 'x'.repeat(24), N]) check('own words: an id that is not on the list reaches nobody', a.say(x)?.why === 'unknown' && !b.last('say'), rot(x));
  for (const x of ['Hi!', 'hello there', `${N} hi`, 'HI', 'hi ', 'x'.repeat(25), '', '<b>hi</b>', 5, null, ['hi'], { id: 'hi' }]) check('own words: text is refused before it is read', !parseClientMessage(JSON.stringify({ t: 'say', x })).ok, JSON.stringify(x));
  a.send({ t: 'say', x: 'my own words' });
  T += 3; a.send({ t: 'say', x: 'hi', text: 'my own words', name: 'Fake', heard: 'own words' });
  check('own words: nor can they ride along with a real one', b.all('say').length === 1 && !JSON.stringify(b.all('say')).includes('own words') && Object.keys(b.last('say')).sort().join() === 'n,p,t,x');
}
// ---------- blocking ----------
{
  const game = campus(), a = player(game, 'Ann', 0, 0), m = player(game, 'Mean', 4, 0);
  tick(game);
  const pid = a.last('add')?.p.find((p) => p.n === m.nid)?.p;
  check('block: players are known by a public id that is not their credential', /^[\w-]{12}$/.test(pid ?? '') && !m.welcome.token.includes(pid));
  a.clear(); m.clear();
  a.send({ t: 'block', w: [pid], on: 1 }); tick(game);
  check('block: the blocked player disappears', a.last('rm')?.n.includes(m.nid));
  a.clear(); m.send({ t: 'st', q: 1, x: 4.2, y: 0, z: 0, h: 0, m: MODE.walk, g: 1, vy: 0, l: 0, ack: 0 }); tick(game, 10); m.say('hi');
  check('...and nothing more comes of them: no movement, no figure, no chat', !a.last('add') && !a.all('u').some((u) => u.p.some((e) => e[0] === m.nid)) && !a.last('say'));
  check('...while they notice nothing', !m.last('rm') && !m.last('err'));
  a.send({ t: 'block', w: [pid], on: 0 }); tick(game);
  check('block: undone, they are back', a.last('add')?.p.some((p) => p.n === m.nid));
  const map = player(game, 'Map', 0, 0, { spawn: false });
  map.send({ t: 'block', w: [pid], on: 1 }); map.send({ t: 'map', on: 1 });
  check('block: no dot on the starting map either', map.last('pm').p.length === 1 && map.last('pm').p[0][0] === a.nid);
  m.drop(); T += 1000; game.sweep();
  const later = player(game, 'New name', 4, 0, { token: m.welcome.token }), viewer = player(game, 'V', 0, 0);
  tick(game);
  check('block: the public id is the same on a later visit, whatever the name', viewer.last('add')?.p.find((p) => p.n === later.nid)?.p === pid);
}
// ---------- the owner's switch ----------
const dir = mkdtempSync(path.join(tmpdir(), 'chat-check-'));
try {
  const game = campus({ DATA: dir }), a = player(game, 'A', 0, 0), b = player(game, 'B', 3, 0);
  game.chat.setState('frozen');
  check('freeze: nobody can send, and everyone is told', a.last('chat')?.state === 'frozen' && a.say('hi').why === 'frozen' && !b.last('say') && player(campus({ DATA: dir }), 'E', 0, 0).welcome.chat === 'frozen');
  game.chat.setState('off');
  check('nuke: off at once for everyone', a.last('chat')?.state === 'off' && a.say('hi').why === 'off');
  const restarted = campus({ DATA: dir });
  check('nuke: still off after a restart', restarted.chat.state === 'off' && player(restarted, 'D', 0, 0).welcome.chat === 'off');
  writeFileSync(path.join(dir, 'chat-state'), '');
  check('nuke: a damaged state file never brings chat back', campus({ DATA: dir }).chat.state === 'off');
  check('chat: on again', restarted.chat.setState('on') === 'on' && campus({ DATA: dir }).chat.state === 'on');
  check('chat is off unless asked for', campus({ MP_CHAT: '' }).chat.state === 'off' && campus({ MP_CHAT: '' }).chat.setState('on') === 'off');

  const key = 'k'.repeat(40), running = await startServer({ MP_PORT: '0', PORT: '0', MP_HOST: '127.0.0.1', MP_WORLD: '0', MP_NPC: '0', MP_CHAT: '1', MP_ADMIN_KEY: key }, { log: () => {} });
  const ask = (what, method, auth) => fetch(`http://127.0.0.1:${running.port}/mp/admin/${what}`, { method, headers: auth ? { Authorization: `Bearer ${auth}` } : {} });
  check('owner: nothing there without the key', (await ask('state', 'GET')).status === 404 && (await ask('chat-log', 'GET')).status === 404 && (await ask('chat/nuke', 'POST', 'wrong')).status === 404 && running.game.chat.state === 'on');
  check('owner: with it, the switch and the saved chat', (await (await ask('chat/freeze', 'POST', key)).json()).chat === 'frozen' && (await (await ask('chat/nuke', 'POST', key)).json()).chat === 'off' && (await (await ask('chat/on', 'POST', key)).json()).chat === 'on' && Array.isArray((await (await ask('chat-log', 'GET', key)).json()).days));
  await running.stop();
} finally { rmSync(dir, { recursive: true, force: true }); }
// ---------- the chat log ----------
const logs = mkdtempSync(path.join(tmpdir(), 'chat-log-check-'));
try {
  const game = campus({ DATA: logs }), a = player(game, 'A', 0, 0); player(game, 'B', 3, 0);
  check('log: players are told that chat is kept, where it is', a.welcome.chatKept === true && !player(campus(), 'X', 0, 0).welcome.chatKept);
  a.say('hi'); a.say('nope'); a.say('fight-on'); game.sweep();
  const day = new Date(T * 1000).toISOString().slice(0, 10), read = (g) => g.chat.day(day).trim().split('\n').map((l) => JSON.parse(l));
  const lines = read(game);
  check('log: every message is kept in words, with who and when', lines.length === 2 && lines[0].text === 'Hi!' && lines[0].heard === 1 && lines[0].name === 'A' && lines[0].player && lines[0].at && lines[1].text === 'Fight On!');
  check('log: without credentials or addresses', !game.chat.day(day).includes(a.welcome.token) && !game.chat.day(day).includes('1.1.1.1'));
  a.say('bye'); game.shutdown();
  const next = campus({ DATA: logs }); player(next, 'C', 0, 0).say('yes'); next.sweep();
  check('log: nothing is lost in a restart', read(next).map((l) => l.text).join() === 'Hi!,Fight On!,Bye!,Yes!');
  check('log: only days can be asked for', next.chat.days().join() === day && next.chat.day('../players') === null && next.chat.day('2001-01-01') === null);
  const small = campus({ DATA: logs }); T += 86400 * 2; const config = loadConfig({ MP_WORLD: '0', MP_CHAT: '1', DATA: logs }); config.chat.logBytes = 100;
  const full = createGame({ config, now: () => T, wallNow: () => T * 1000 }); player(full, 'D', 0, 0).say('hi'); full.sweep();
  check('log: past its size limit the oldest day goes, never the newest', full.chat.days().length === 1 && full.chat.days()[0] !== day && small.chat.keeps);
} finally { rmSync(logs, { recursive: true, force: true }); }
// ---------- names, with chat off as well ----------
{
  const game = campus({ MP_CHAT: '' }), bad = player(game, N, 0, 0), fine = player(game, 'Niamh', 3, 0);
  check('names: a slur becomes a guest name, and the browser is told', /^Guest \d+$/.test(bad.welcome.name) && bad.welcome.badName === true && fine.welcome.name === 'Niamh' && !fine.welcome.badName);
  const sign = player(game, N.replace('i', '!'), 6, 0);
  check('names: nor one whose sign would be dropped from it', sign.welcome.badName === true && /^Guest/.test(sign.welcome.name));
}
// ---------- messages and the browser's list ----------
for (const m of [{ t: 'say' }, { t: 'say', x: 5 }, { t: 'say', x: 'x'.repeat(2000) }, { t: 'report', m: 1 }, { t: 'block', w: [], on: 1 }, { t: 'block', w: ['no'], on: 1 }, { t: 'block', w: 'abcdefghijkl', on: 1 }]) check('malformed chat messages are refused', !parseClientMessage(JSON.stringify(m)).ok, JSON.stringify(m).slice(0, 50));
check('a hundred blocks fit in one message', parseClientMessage(JSON.stringify({ t: 'block', w: Array(100).fill('abcdefghijkl'), on: 1 })).ok);
{
  const kept = new Map(), storage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
  const people = createPeople(storage);
  people.set('aaaaaaaaaaaa', 'muted', 'M'); people.set('bbbbbbbbbbbb', 'blocked', 'B');
  const later = createPeople(storage);
  check('muted and blocked players are remembered', later.kind('aaaaaaaaaaaa') === 'muted' && later.blocked.join() === 'bbbbbbbbbbbb');
  later.set('bbbbbbbbbbbb', null);
  check('...until undone', createPeople(storage).kind('bbbbbbbbbbbb') === null);
}
console.log(failed ? `Chat: ${failed} of ${count} checks failed.` : `Chat: all ${count} checks passed.`);
process.exit(failed ? 1 : 0);
