// The painted surfaces of interiors, drawn on canvases when an interior is
// first entered. Each is a light gray-to-white pattern that the color of the
// shape tints, except the stone and the pictures, which have their own colors.
import * as THREE from 'three';

function random(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
function canvas(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const gray = (v) => `rgb(${v | 0},${v | 0},${v | 0})`;

const DRAW = {
  // Long slate tiles laid in a running bond, as in the lobby photographs
  tile(g, n) {
    const r = random(7), rows = 8, h = n / rows;
    g.fillStyle = gray(150); g.fillRect(0, 0, n, n);
    for (let row = 0; row < rows; row++) for (let i = -1; i < 4; i++) {
      const w = n / 4, x = i * w + (row % 2) * w * 0.5;
      const v = 205 + r() * 45;
      for (const at of [x, x + n]) { g.fillStyle = gray(v); g.fillRect(at + 1, row * h + 1, w - 2, h - 2); }
    }
  },
  wood(g, n) {
    const r = random(11);
    g.fillStyle = gray(236); g.fillRect(0, 0, n, n);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(120,70,20,${0.02 + r() * 0.05})`; g.fillRect(r() * n, 0, 1 + r() * 3, n); }
  },
  carpet(g, n) {
    const r = random(23);
    g.fillStyle = gray(225); g.fillRect(0, 0, n, n);
    for (let i = 0; i < 9000; i++) { g.fillStyle = gray(180 + r() * 75); g.fillRect(r() * n, r() * n, 2, 2); }
  },
  stone(g, n) {
    const r = random(31), colors = ['#8c8374', '#a0937c', '#77736b', '#9a8a70', '#6d6a66', '#b0a48c', '#857a68'];
    g.fillStyle = '#4c4843'; g.fillRect(0, 0, n, n);
    for (let y = 0; y < n;) {
      const h = Math.min(n - y, 24 + r() * 34);
      for (let x = 0; x < n;) {
        const w = Math.min(n - x, 40 + r() * 80);
        g.fillStyle = colors[(r() * colors.length) | 0];
        g.beginPath(); g.roundRect(x + 2, y + 2, w - 4, h - 4, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.09)'; g.fillRect(x + 6, y + 4, w - 14, 5);
        x += w;
      }
      y += h;
    }
  },
  // What is seen through a window: sky, trees and a brick building across the way, a little out of focus
  view(g, n) {
    const r = random(41), sky = g.createLinearGradient(0, 0, 0, n);
    sky.addColorStop(0, '#a9cdf0'); sky.addColorStop(0.6, '#e6f0f6'); sky.addColorStop(1, '#dfe6da');
    g.fillStyle = sky; g.fillRect(0, 0, n, n);
    g.filter = 'blur(3px)';
    g.fillStyle = '#c08a72'; g.fillRect(n * 0.08, n * 0.42, n * 0.42, n * 0.5);
    g.fillStyle = '#e9ddc9'; for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) g.fillRect(n * (0.12 + i * 0.075), n * (0.48 + k * 0.17), n * 0.035, n * 0.1);
    for (let i = 0; i < 90; i++) {
      const x = r() * n, y = n * (0.62 + r() * 0.3), s = 14 + r() * 30;
      g.fillStyle = `hsl(${95 + r() * 25} ${28 + r() * 15}% ${34 + r() * 22}%)`;
      for (const at of [x - n, x, x + n]) { g.beginPath(); g.arc(at, y, s, 0, 7); g.fill(); }
    }
    g.fillStyle = '#b9b3a6'; g.fillRect(0, n * 0.92, n, n * 0.08);
  },
  // Stained glass, one whole window: leaded panes in pale tints, a rose high up, a band of cardinal and gold
  glass(g, n) {
    const r = random(41), tints = ['#dfe8e2', '#cfdde6', '#efe3bd', '#e6ece4', '#d5e0ea', '#e9d3b0'];
    for (let y = 0; y < 22; y++) for (let x = 0; x < 9; x++) { const edge = x === 0 || x === 8; g.fillStyle = edge ? ['#a3232b', '#d9a23a', '#34598c'][y % 3] : y === 14 ? ['#b3262d', '#e0ad42'][x % 2] : tints[Math.floor(r() * tints.length)]; g.fillRect((x * n) / 9, (y * n) / 22, n / 9 + 1, n / 22 + 1); }
    g.strokeStyle = '#4b4a48'; g.lineWidth = 3;
    for (let x = 0; x <= 9; x++) { g.beginPath(); g.moveTo((x * n) / 9, 0); g.lineTo((x * n) / 9, n); g.stroke(); }
    for (let y = 0; y <= 22; y++) { g.beginPath(); g.moveTo(0, (y * n) / 22); g.lineTo(n, (y * n) / 22); g.stroke(); }
    g.save(); g.translate(n / 2, n * 0.27); g.scale(1, 0.42); // a window is taller than it is wide
    for (const [rad, count, colors] of [[n * 0.36, 16, ['#a3232b', '#34598c']], [n * 0.26, 12, ['#d9a23a', '#7a2f5c']], [n * 0.15, 8, ['#34598c', '#c8452f']]]) for (let i = 0; i < count; i++) {
      g.fillStyle = colors[i % 2]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, rad, (i / count) * Math.PI * 2, ((i + 1) / count) * Math.PI * 2); g.closePath(); g.fill(); g.stroke();
    }
    g.fillStyle = '#ffd873'; g.beginPath(); g.arc(0, 0, n * 0.06, 0, 7); g.fill(); g.stroke(); g.restore();
  },
  mail(g, n) {
    g.fillStyle = gray(150); g.fillRect(0, 0, n, n);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) {
      g.fillStyle = gray(222); g.fillRect((x * n) / 6 + 2, (y * n) / 8 + 2, n / 6 - 4, n / 8 - 4);
      g.fillStyle = gray(110); g.fillRect((x * n) / 6 + n / 12 - 4, (y * n) / 8 + n / 16, 8, 8);
    }
  },
};

// The atlas of signs and posters: 8 x 8 cells; the lower half holds 128 small room signs, 16 to a row
const CELLS = 8;
const cell = (col, row, w = 1, h = 1) => [col / CELLS, 1 - (row + h) / CELLS, (col + w) / CELLS, 1 - row / CELLS];
export const PICTURES = {
  city: cell(0, 0, 2, 1), fightOn: cell(2, 0, 2, 1), photos: cell(4, 0, 2, 1), flowers: cell(6, 0, 1, 1), sun: cell(7, 0, 1, 1),
  wave: cell(0, 1, 2, 1), notices: cell(2, 1, 2, 1), welcome: cell(4, 1, 4, 1),
  stairs: cell(0, 2, 2, 1), elevator: cell(2, 2, 2, 1), exit: cell(4, 2, 2, 1), restroom: cell(6, 2, 2, 1),
  desk: cell(0, 3, 4, 1), lounge: cell(4, 3, 2, 1),
  screen: cell(6, 3, 2, 1),
  room: (index) => cell((index % 16) / 2, 4 + Math.floor(index / 16) / 2, 0.5, 0.5),
};

function pictures(rooms, name) {
  const t = canvas(2048, (g, full) => {
    g.scale(full / 1024, full / 1024);
    const n = 1024, s = n / CELLS, r = random(5);
    const at = (col, row, w, h, back, draw) => { g.save(); g.translate(col * s, row * s); g.beginPath(); g.rect(0, 0, w * s, h * s); g.clip(); g.fillStyle = back; g.fillRect(0, 0, w * s, h * s); draw(w * s, h * s); g.restore(); };
    const words = (text, x, y, px, color, font = 'Georgia, serif') => { g.fillStyle = color; g.font = font.startsWith('italic') ? `italic 700 ${px}px ${font.slice(7)}` : `700 ${px}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y); };
    const sans = 'Helvetica, Arial, sans-serif';
    at(0, 0, 2, 1, '#d9d9d6', (w, h) => { for (let i = 0; i < 46; i++) { const b = 20 + r() * 80; g.fillStyle = gray(30 + r() * 110); g.fillRect(r() * w, h - b, 8 + r() * 12, b); } });
    at(2, 0, 2, 1, '#990000', (w, h) => { g.strokeStyle = '#ffcc00'; g.lineWidth = 5; g.strokeRect(7, 7, w - 14, h - 14); words('FIGHT ON', w / 2, h / 2, 42, '#ffcc00'); });
    at(4, 0, 2, 1, '#8b9096', (w) => { for (let i = 0; i < 15; i++) { const x = 10 + (i % 5) * 48, y = 8 + Math.floor(i / 5) * 40; g.fillStyle = '#f5f3ee'; g.fillRect(x, y, 38, 32); g.fillStyle = `hsl(${r() * 360} 35% ${40 + r() * 25}%)`; g.fillRect(x + 3, y + 3, 32, 22); } });
    at(6, 0, 1, 1, '#f4efe2', () => { for (let i = 0; i < 9; i++) { const x = 22 + (i % 3) * 42, y = 22 + Math.floor(i / 3) * 42; g.fillStyle = ['#d9573f', '#e6a23c', '#3f9c96'][i % 3]; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + 9 * Math.cos(k), y + 9 * Math.sin(k), 6, 0, 7); g.fill(); } g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } });
    at(7, 0, 1, 1, '#f3b562', (w, h) => { g.fillStyle = '#d8573c'; g.beginPath(); g.arc(w / 2, h * 0.55, 34, 0, 7); g.fill(); g.fillStyle = '#6b2d43'; g.fillRect(0, h * 0.7, w, h); });
    at(0, 1, 2, 1, '#f1e4c8', (w, h) => { ['#2b5c78', '#3f86a0', '#7cb6bd'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 6) g.lineTo(x, h * (0.35 + i * 0.2) + Math.sin(x / 22 + i) * 9); g.lineTo(w, h); g.fill(); }); });
    at(2, 1, 2, 1, '#b98f5e', () => { for (let i = 0; i < 12; i++) { g.fillStyle = ['#fffdf5', '#ffe08a', '#bfe3d0', '#f7b7a8'][i % 4]; g.fillRect(8 + (i % 6) * 41, 10 + Math.floor(i / 6) * 58, 33, 44); g.fillStyle = 'rgba(0,0,0,.4)'; for (let k = 0; k < 4; k++) g.fillRect(13 + (i % 6) * 41, 20 + Math.floor(i / 6) * 58 + k * 8, 22, 2); } });
    at(4, 1, 4, 1, '#990000', (w, h) => words(name.toUpperCase(), w / 2, h / 2, Math.min(66, 700 / name.length), '#ffcc00'));
    at(0, 2, 2, 1, '#3b3f44', (w, h) => words('STAIRS', w / 2, h / 2, 46, '#ffffff', sans));
    at(2, 2, 2, 1, '#3b3f44', (w, h) => words('ELEVATOR', w / 2, h / 2, 40, '#ffffff', sans));
    at(4, 2, 2, 1, '#f7f7f2', (w, h) => words('EXIT', w / 2, h / 2, 74, '#1d8a45', sans));
    at(6, 2, 2, 1, '#3b3f44', (w, h) => words('RESTROOM', w / 2, h / 2, 38, '#ffffff', sans));
    at(0, 3, 4, 1, '#f3f0e8', (w, h) => words('CUSTOMER SERVICE', w / 2, h / 2, 44, '#990000', sans));
    at(4, 3, 2, 1, '#3b3f44', (w, h) => words('LOUNGE', w / 2, h / 2, 46, '#ffffff', sans));
    at(6, 3, 2, 1, '#c22a45', (w, h) => { const glow = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.6); glow.addColorStop(0, '#d8455c'); glow.addColorStop(1, '#a3152f'); g.fillStyle = glow; g.fillRect(0, 0, w, h); words('FIGHT ON!', w / 2, h / 2, 42, '#ffd23c', `italic ${sans}`); });
    rooms.forEach((room, i) => at((i % 16) / 2, 4 + Math.floor(i / 16) / 2, 0.5, 0.5, '#990000', (w, h) => words(room, w / 2, h / 2, Math.min(27, 88 / room.length), '#ffffff', sans)));
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// rooms: the names to paint on the door signs; name: the building's, for its welcome sign
export function createInteriorMaterials(rooms, name) {
  const make = (map) => new THREE.MeshBasicMaterial({ map, vertexColors: true, fog: false, toneMapped: false });
  const materials = { plain: make(null), pictures: make(pictures(rooms, name)) };
  for (const [name, draw] of Object.entries(DRAW)) materials[name] = make(canvas(512, draw));
  return materials;
}
