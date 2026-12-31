// Everything seen on the guard duty screen, drawn as an old game would: small
// sprites written out as text, one letter a pixel, and a tiny font. Nothing
// but a 2D canvas is needed.
import { SCREEN, SPOTS, STATUE, PAINT, COMPLAINTS } from './guard-rules.js';

const COLORS = {
  k: '#101018', w: '#FFFFFF', e: '#FFF29A', b: '#8A5430', d: '#5E3519', t: '#D9A871', B: '#2D7DD2', y: '#FFC72C', r: '#990000', R: '#C8202C', s: '#F0C08A', n: '#C07B45',
  g: '#2F7A3A', G: '#1F5A2B', l: '#59A84B', o: '#A8702F', O: '#6E4518', h: '#E2A94C', c: '#B9BCC4', C: '#8A8E9A', D: '#5F6370', x: '#E9E4D6',
};
const S = {
  // Looking over a bush. The eyes are in the same place on everybody: in the dark they are all you get
  bruin: ['..bb......bb..', '.bttb.BB.bttb.', '..bBBBBBBBBb..', '..yyyyyyyyyy..', '.bbbbbbbbbbbb.', '.bbwkbbbbwkbb.', '.bbwkbttbwkbb.', '.bbbttkkttbbb.', '..bbttttttbb..', '...bbbbbbbb...'],
  squirrel: ['...n......n...', '..nnn....nnn..', '..nnnnnnnnnn..', '..nnnnnnnnnn..', '..nnnnnnnnnn..', '..nwknnnnwkn..', '..nwknttnwkn..', '...nnnkknnn...', '....ntwwtn....', '.....tttt.....'],
  student: ['...rrrrrrrr...', '..rrrryyrrrr..', '..rrrrrrrrrr..', '.RRRRRRRRRRRR.', '..ssssssssss..', '..kwkssskwkss.', '..kwkkkkkwkss.', '..ssssssssss..', '...ssskkkss...', '....ssssss....'],
  dog: ['..oo......oo..', '.oOOo.oo.oOOo.', '.oOohhohhoOOo.', '..OhhohhohhO..', '..hhhhhhhhhh..', '..hwkhhhhwkh..', '..hwkhxxhwkh..', '..hhxxkkxxhh..', '...hxxxxxxh...', '....xxRRxx....'],
  // The dash: a head, a shirt that gives it all away, and a paint can
  run1: ['..bb......bb..', '.bbbBBBBBBbbb.', '..byyyyyyyyb..', '..bbwkbbwkbb..', '..bbbtkktbbb..', '...bbttttbb...', '..BBBBBBBBBB..', '.bBByBByBBBBb.', 'bbBByyyyBBB.bb', '..BBBBBBBBB.CC', '...bbb.bbb.CBC', '..bbb...bbbCCC', '..dd......dd..'],
  run2: ['..bb......bb..', '.bbbBBBBBBbbb.', '..byyyyyyyyb..', '..bbwkbbwkbb..', '..bbbtkktbbb..', '...bbttttbb...', '..BBBBBBBBBB..', '.bBByBByBBBBb.', 'bbBByyyyBBB.bb', '..BBBBBBBBB.CC', '....bbbbb..CBC', '....bbbb...CCC', '....dddd......'],
  bush: ['.......llll...............', '....lllgggllll...lll......', '..lllggggggggglllgggll....', '.llgggggglggggggggggggll..', '.lgggglggggggglgggggggglll', 'lggggggggglgggggggglgggggl', 'lgglggggggggggglgggggggggg', 'gggggggGggggggggggGgggglgg', 'ggGggggggglgggGgggggggggGg', 'gggggGggggggggggggglgggggG', '.ggggggggGggggGgggggggGgG.', '.GgGggGgggggggggGgggGgGGG.', '..GGGGgGGgGGgGGgGGGgGGGG..', '....GGGGGGGGGGGGGGGGGG....'],
  // Tommy, from the front: helmet and crest, sword arm out, shield
  tommy: ['..........RRRR............', '........RRRRRRR...........', '........RoooooRR..........', '........ooOOOoR...........', '........oOssOo............', '.c.......OssO.............', '.cc......ooo..............', '..cc...ooooooo....yy......', '...cc.oohoooohoo.yRRy.....', '....ooooohohooooyRRRRy....', '....oo.oooooooo.yRyyRy....', '.......oohoohoo.yRyyRy....', '.......oooooooo.yRRRRy....', '.......ohhhhhho..yRRy.....', '......RRoRRoRRoR..yy......', '......RoRRoRRoRR..........', '......ooo....ooo..........', '......ooo....oooo.........', '.....ooo......ooo.........', '.....ooo.......oo.........', '....yyo........oyy........', '....ooo.........ooo.......', '...OOOOOOOOOOOOOOOOOO.....'],
};
export const FONT = Object.fromEntries(Object.entries({
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101',
  N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101111011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  '.': '000000000000010', ',': '000000000010100', '!': '010010010000010', '?': '110001010000010', "'": '010010000000000', '-': '000000111000000', '+': '000010111010000', ':': '000010000010000', '/': '001001010100100', ' ': '000000000000000', '=': '000111000111000',
}));

const sprites = new Map();
function sprite(name) {
  if (sprites.has(name)) return sprites.get(name);
  const rows = S[name], c = document.createElement('canvas');
  c.width = Math.max(...rows.map((r) => r.length)); c.height = rows.length;
  const g = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((p, x) => { if (p !== '.') { g.fillStyle = COLORS[p]; g.fillRect(x, y, 1, 1); } }));
  sprites.set(name, c);
  return c;
}
export function draw(g, name, x, y, flip = false) { // x: the middle, y: the top
  const s = sprite(name);
  x = Math.round(x - s.width / 2); y = Math.round(y);
  if (!flip) { g.drawImage(s, x, y); return; }
  g.save(); g.translate(x + s.width, y); g.scale(-1, 1); g.drawImage(s, 0, 0); g.restore();
}
// align: 0 left, 0.5 middle, 1 right
export function write(g, text, x, y, color = '#FFFFFF', size = 1, align = 0.5, shadow = true) {
  const line = String(text).toUpperCase();
  let left = Math.round(x - (line.length * 4 - 1) * size * align);
  for (const ch of line) {
    const bits = FONT[ch] ?? FONT['?'];
    for (const [off, fill] of shadow ? [[size, '#05060F'], [0, color]] : [[0, color]]) { g.fillStyle = fill; for (let i = 0; i < 15; i++) if (bits[i] === '1') g.fillRect(left + (i % 3) * size + off, y + Math.floor(i / 3) * size + off, size, size); }
    left += 4 * size;
  }
}

let ground = null;
function backdrop() {
  if (ground) return ground;
  ground = Object.assign(document.createElement('canvas'), { width: SCREEN.w, height: SCREEN.h });
  const g = ground.getContext('2d'), box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  box('#3A4C8C', 0, 0, 256, 80);
  for (let i = 0; i < 46; i++) box(i % 5 ? '#C9D2F2' : '#FFF29A', Math.floor(rnd() * 256), Math.floor(rnd() * 46), 1, 1);
  box('#F4EFCF', 214, 10, 12, 12); box('#F4EFCF', 212, 12, 16, 8); box('#3A4C8C', 210, 9, 9, 9); // the moon
  // Bovard behind: brick, arches, and its tower
  box('#8C4436', 36, 40, 184, 42); box('#A95745', 36, 40, 184, 3); box('#D8C7A2', 36, 46, 184, 2);
  box('#8C4436', 112, 14, 32, 40); box('#D8C7A2', 112, 24, 32, 2); box('#A95745', 110, 11, 36, 4); box('#8C4436', 118, 6, 20, 6);
  for (let x = 46; x < 214; x += 14) if (x < 104 || x > 146) { box('#D8C7A2', x - 1, 53, 9, 15); box('#2A2C48', x, 55, 7, 13); box('#2A2C48', x + 1, 54, 5, 1); }
  for (const x of [118, 125, 132]) { box('#2A2C48', x, 30, 5, 14); }
  for (const [x, y] of [[60, 55], [172, 55], [132, 30]]) box('#FFD77A', x, y + 2, 5, 6); // somebody is up late
  box('#2F6B38', 0, 80, 256, 112);
  for (let i = 0; i < 420; i++) box(i % 2 ? '#3A7D42' : '#265A2E', Math.floor(rnd() * 256), 82 + Math.floor(rnd() * 110), 2, 1);
  // The plaza and the path to it
  for (let y = 120; y < 192; y++) { const half = y < 152 ? Math.round(46 * Math.sqrt(Math.max(0, 1 - ((y - 138) / 16) ** 2))) : 0, path = y > 146 ? 15 + (y - 146) * 0.25 : 0, w = Math.round(Math.max(half, path)); if (w) { box('#A79B88', 128 - w, y, w * 2, 1); if (y % 6 === 0) box('#8D8272', 128 - w, y, w * 2, 1); } }
  // The pedestal
  box('#8A8E9A', 100, 130, 56, 8); box('#B9BCC4', 104, 96, 48, 34); box('#D5D8DE', 104, 96, 48, 3); box('#8A8E9A', 104, 127, 48, 3); box('#5F6370', 110, 104, 36, 14); write(g, 'TROJAN', 128, 108, '#E9E4D6', 1, 0.5, false);
  return ground;
}

const SPLATS = [[-8, -58], [9, -48], [-3, -36], [14, -28], [-15, -24]]; // from the pedestal's foot
let dark = null;
// game: guard-rules.js; light: { x, y }; time: seconds, for wobbling
export function drawScene(g, game, light, time) {
  g.drawImage(backdrop(), 0, 0);
  draw(g, 'tommy', STATUE.x + 2, 73);
  for (let i = 0; i < game.paint; i++) {
    const [dx, dy] = SPLATS[i], x = STATUE.x + dx, y = STATUE.y + dy;
    g.fillStyle = '#2D7DD2'; g.fillRect(x - 4, y - 2, 9, 5); g.fillRect(x - 2, y - 4, 5, 9); g.fillRect(x - 6, y - 4, 2, 2); g.fillRect(x + 6, y + 2, 2, 2); g.fillRect(x - 2, y + 5, 1, 5); g.fillRect(x + 2, y + 5, 1, 3);
  }
  // Back to front: whoever is looking over a bush stands behind it
  SPOTS.map((spot, i) => ({ spot, v: game.visitors.find((v) => v.spot === i) })).sort((a, b) => a.spot.y - b.spot.y).forEach(({ spot, v }) => {
    if (v?.phase === 'peek') draw(g, v.kind, spot.x, spot.y - 12 - 12 * Math.min(1, v.t * 7));
    const shake = v?.phase === 'hide' && Math.sin(v.t * 4.5) > -0.2 ? Math.round(Math.sin(v.t * 42)) : 0;
    draw(g, 'bush', spot.x + shake, spot.y - 13);
  });
  for (const v of game.visitors) if (v.phase === 'dash') { const p = game.at(v); draw(g, Math.floor(v.t * 9) % 2 ? 'run1' : 'run2', p.x, p.y - 7, SPOTS[v.spot].x > STATUE.x); }

  // Night over all of it, with holes for the flashlight and the lamp on Tommy
  dark ??= Object.assign(document.createElement('canvas'), { width: SCREEN.w, height: SCREEN.h });
  const d = dark.getContext('2d');
  d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, SCREEN.w, SCREEN.h);
  d.fillStyle = 'rgba(5,7,30,.8)'; d.fillRect(0, 0, SCREEN.w, SCREEN.h);
  d.globalCompositeOperation = 'destination-out';
  const hole = (cx, cy, r, strength) => { d.fillStyle = `rgba(0,0,0,${strength})`; for (let y = -r; y <= r; y += 2) { const w = Math.floor(Math.sqrt(r * r - y * y) / 2) * 2; d.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2, 2); } };
  hole(STATUE.x, 104, 42, 0.35); hole(STATUE.x, 104, 32, 0.4);
  if (light) { hole(light.x, light.y, 30, 0.55); hole(light.x, light.y, 23, 0.97); }
  g.drawImage(dark, 0, 0);

  // Eyes shine in the dark, whoever they belong to
  for (const v of game.visitors) {
    if (v.phase !== 'peek' || (light && Math.hypot(SPOTS[v.spot].x - light.x, SPOTS[v.spot].y - 15 - light.y) < 20)) continue;
    if ((v.t * 1.3) % 1 > 0.93) continue; // a blink
    const { x, y } = SPOTS[v.spot], top = Math.round(y - 12 - 12 * Math.min(1, v.t * 7)) + 5;
    g.fillStyle = '#FFF29A'; g.fillRect(x - 4, top, 2, 2); g.fillRect(x + 2, top, 2, 2);
  }
}

export function drawStatus(g, game, best) {
  g.fillStyle = '#05060F'; g.fillRect(0, 0, SCREEN.w, 9);
  write(g, `${game.plan.day}`, 3, 2, '#FFC72C', 1, 0, false);
  write(g, `SCORE ${String(game.score).padStart(6, '0')}`, 128, 2, '#FFFFFF', 1, 0.5, false);
  write(g, `BEST ${best}`, SCREEN.w - 3, 2, '#8FA0D8', 1, 1, false);
  g.fillStyle = '#05060F'; g.fillRect(0, SCREEN.h - 9, SCREEN.w, 9);
  write(g, 'PAINT', 3, SCREEN.h - 7, '#7DB8F5', 1, 0, false);
  for (let i = 0; i < PAINT; i++) { g.fillStyle = i < game.paint ? '#2D7DD2' : '#262A44'; g.fillRect(26 + i * 7, SCREEN.h - 7, 5, 5); }
  write(g, 'COMPLAINTS', SCREEN.w - 40, SCREEN.h - 7, '#FF9C8F', 1, 1, false);
  for (let i = 0; i < COMPLAINTS; i++) { g.fillStyle = i < game.complaints ? '#FF5148' : '#262A44'; g.fillRect(SCREEN.w - 37 + i * 7, SCREEN.h - 7, 5, 5); }
}
export function drawAim(g, x, y, ready) {
  x = Math.round(x); y = Math.round(y);
  g.fillStyle = ready ? '#FFC72C' : '#8A8E9A';
  for (const [dx, dy, w, h] of [[-7, 0, 4, 1], [4, 0, 4, 1], [0, -7, 1, 4], [0, 4, 1, 4]]) g.fillRect(x + dx, y + dy, w, h);
}
