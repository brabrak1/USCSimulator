// The faces of USC Village's shop signs, drawn by hand on a canvas after street
// photographs (Look Around, 2026): the same words, colors, shapes and kind of
// lettering. No photograph or logo file is used. Emblems with a figure in them
// (Starbucks, Rock & Reilly's, Yoboseyo!) are simplified stand-ins.
// Every face is a function (ctx, w, h) that paints a w x h pixel panel at 0, 0.
const SANS = "'Helvetica Neue', Arial, sans-serif", ROUND = "'Avenir Next', 'Nunito', 'Trebuchet MS', sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif", SCRIPT = "'Snell Roundhand', 'Brush Script MT', 'Segoe Script', cursive", SLAB = "'Cooper Black', 'Rockwell Extra Bold', Rockwell, Georgia, serif";
const NIGHT = '#1d1d20';

// One line of lettering, fitted to a box. fat: thickens the strokes by that part of the letter height
function line(ctx, text, x, y, w, h, { font = SANS, weight = 700, color = '#fff', style = '', spacing = 0, fat = 0, slant = 0 } = {}) {
  ctx.save();
  ctx.font = `${style} ${weight} 100px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const letters = spacing ? [...text].join(' '.repeat(spacing)) : text;
  const scale = Math.min((h / 100) * 1.3, w / (ctx.measureText(letters).width + 100 * fat));
  ctx.translate(x, y);
  if (slant) ctx.rotate(slant);
  ctx.scale(scale, scale);
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  if (fat) { ctx.lineWidth = 100 * fat; ctx.strokeText(letters, 0, 6); }
  ctx.fillText(letters, 0, 6);
  ctx.restore();
}
const disc = (ctx, x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
const ring = (ctx, x, y, r, width, color) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); };
const fill = (ctx, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(0, 0, w, h); };
// Words bent round a circle, reading clockwise from the top (or along the bottom)
function bent(ctx, text, x, y, r, size, color, bottom = false, step = 0.62) {
  const letters = [...text], turn = (size * step) / r;
  ctx.fillStyle = color; ctx.font = `700 ${size}px ${ROUND}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  letters.forEach((c, i) => {
    const a = (i - (letters.length - 1) / 2) * turn * (bottom ? -1 : 1);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.translate(0, bottom ? r : -r); ctx.fillText(c, 0, 0); ctx.restore();
  });
}
function moon(ctx, x, y, r) { // a cookie with a bite out of it
  disc(ctx, x, y, r, '#f0d9a0'); disc(ctx, x + r * 0.42, y - r * 0.28, r * 0.82, '#1f2a4d');
  for (const [a, b] of [[-0.62, 0.1], [-0.35, 0.6], [0.1, 0.78]]) disc(ctx, x + a * r, y + b * r, r * 0.1, '#6b4426');
}
const bullseye = (ctx, x, y, r, red = '#cc0000', white = '#fff') => { disc(ctx, x, y, r, red); disc(ctx, x, y, r * 0.68, white); disc(ctx, x, y, r * 0.36, red); };

const words = (text, options) => (ctx, w, h) => line(ctx, text, w / 2, h / 2, w * 0.96, h * 0.92, options);
// Lines of words on a plain board
const board = (back, lines, options) => (ctx, w, h) => {
  fill(ctx, w, h, back);
  lines.forEach((l, i) => line(ctx, l, w / 2, h * (0.5 + (i - (lines.length - 1) / 2) * (0.66 / lines.length)), w * 0.84, (h * 0.56) / lines.length, options));
};
const round = (back, lines, options, rim = null) => (ctx, w, h) => {
  disc(ctx, w / 2, h / 2, w * 0.49, back);
  if (rim) ring(ctx, w / 2, h / 2, w * 0.45, w * 0.03, rim);
  lines.forEach((l, i) => line(ctx, l, w / 2, h * (0.5 + (i - (lines.length - 1) / 2) * 0.2), w * (lines.length > 1 ? 0.62 : 0.7), h * 0.19, options));
};

// front: over the door. blade: hanging sign, w = h
export const ART = {
  shiekh: { front: words('SHIEKH', { weight: 900, style: 'italic', fat: 0.05 }), blade: round('#f3f3f1', ['SHIEKH'], { weight: 900, style: 'italic', color: '#151515', fat: 0.05 }) },
  amazon: { front: words('amazon', { weight: 800, font: ROUND, fat: 0.03 }), blade: (ctx, w, h) => { fill(ctx, w, h, '#f4f4f2'); line(ctx, 'amazon', w / 2, h * 0.44, w * 0.84, h * 0.3, { weight: 800, font: ROUND, color: '#1b1f26' }); ring(ctx, w / 2, h * 0.1, w * 0.52, w * 0.035, '#f4f4f2'); ctx.strokeStyle = '#f59a1c'; ctx.lineWidth = w * 0.04; ctx.beginPath(); ctx.arc(w / 2, h * 0.28, w * 0.36, Math.PI * 0.25, Math.PI * 0.75); ctx.stroke(); } },
  dulce: { front: words('DULCE', { font: ROUND, weight: 700, spacing: 1 }), blade: round('#3c4142', ['DULCE'], { font: ROUND, spacing: 1 }) },
  credit: { front: words('USC Credit Union', { weight: 700 }), blade: board('#f5f3ee', ['USC', 'Credit', 'Union'], { color: '#990000' }) },
  gogobop: { front: words('GOGOBOP', { font: ROUND, weight: 900 }), blade: round('#c8372f', ['GOGO', 'BOP'], { font: ROUND, weight: 900 }, '#f4e7d6') },
  insomnia: {
    front: (ctx, w, h) => { disc(ctx, h * 0.5, h * 0.5, h * 0.46, '#1f2a4d'); moon(ctx, h * 0.48, h * 0.5, h * 0.3); line(ctx, 'insomnia cookies', h + (w - h) / 2, h / 2, w - h * 1.1, h * 0.9, { font: ROUND, weight: 800, fat: 0.04 }); },
    blade: (ctx, w, h) => { disc(ctx, w / 2, h / 2, w * 0.49, '#1f2a4d'); ring(ctx, w / 2, h / 2, w * 0.45, w * 0.02, '#e9e4d8'); moon(ctx, w / 2, h / 2, w * 0.2); bent(ctx, 'insomnia', w / 2, h / 2, w * 0.33, w * 0.13, '#fff'); bent(ctx, 'cookies', w / 2, h / 2, w * 0.33, w * 0.13, '#fff', true); },
  },
  kenjo: {
    front: (ctx, w, h) => { line(ctx, 'RAMEN', w * 0.25, h / 2, w * 0.44, h * 0.8, { weight: 900 }); line(ctx, 'KENJO', w * 0.74, h / 2, w * 0.48, h * 0.9, { weight: 900, color: '#d5473d' }); },
    blade: (ctx, w, h) => { disc(ctx, w / 2, h / 2, w * 0.49, '#55585c'); line(ctx, 'RAMEN', w / 2, h * 0.36, w * 0.44, h * 0.15, { weight: 900 }); line(ctx, 'KENJ', w * 0.4, h * 0.56, w * 0.5, h * 0.26, { weight: 900 }); ring(ctx, w * 0.76, h * 0.56, w * 0.08, w * 0.05, '#e8c21f'); },
  },
  sunlife: { front: words('SUNLIFE ORGANICS', { font: ROUND, weight: 600 }), blade: (ctx, w, h) => { fill(ctx, w, h, '#dcebf5'); for (let i = 0; i < 9; i++) { ctx.save(); ctx.translate(w / 2, h * 0.52); ctx.rotate(((i - 4) * Math.PI) / 9); ctx.fillStyle = '#e07f86'; ctx.fillRect(-w * 0.015, -h * 0.36, w * 0.03, h * 0.13); ctx.restore(); } disc(ctx, w / 2, h * 0.5, w * 0.15, '#e07f86'); line(ctx, 'SUNLIFE', w / 2, h * 0.78, w * 0.8, h * 0.16, { font: ROUND, color: '#3d5a75' }); } },
  sweetgreen: { front: words('sweetgreen', { font: ROUND, weight: 700, color: '#e6ff55' }), blade: board('#00473c', ['sweet', 'green'], { font: ROUND, color: '#e6ff55' }) },
  mac: { front: words('MAC EZPC', { weight: 800 }), blade: board('#24507a', ['MAC', 'EZPC'], { weight: 800 }) },
  softies: { front: words('softies', { font: SLAB, weight: 900, style: 'italic', slant: -0.12, fat: 0.03 }), blade: board('#d8322b', ['softies'], { font: SLAB, weight: 900, style: 'italic' }) },
  yoboseyo: {
    front: (ctx, w, h) => { line(ctx, 'YOBOSEYO', w / 2, h * 0.28, w * 0.8, h * 0.5, { weight: 900 }); line(ctx, 'SUPERETTE', w / 2, h * 0.74, w * 0.8, h * 0.44, { weight: 900 }); },
    blade: (ctx, w, h) => { disc(ctx, w / 2, h / 2, w * 0.49, '#f6f5f1'); disc(ctx, w / 2, h * 0.42, w * 0.28, NIGHT); disc(ctx, w / 2, h * 0.52, w * 0.2, '#f6f5f1'); for (const s of [-1, 1]) disc(ctx, w * (0.5 + s * 0.08), h * 0.5, w * 0.025, NIGHT); ring(ctx, w / 2, h * 0.57, w * 0.04, w * 0.015, NIGHT); },
  },
  roski: { front: words('USC Roski Eye Institute', { font: SERIF, weight: 600 }), blade: board('#f3f1eb', ['USC Roski', 'Eye Institute'], { font: SERIF, color: '#5b5b5b' }) },
  sephora: { front: words('SEPHORA', { font: ROUND, weight: 500, spacing: 1 }), blade: board('#111113', ['SEPHORA'], { font: ROUND, weight: 500, spacing: 1 }) },
  salon: {
    front: words('THE SALON', { font: ROUND, weight: 500, spacing: 1 }),
    blade: (ctx, w, h) => {
      disc(ctx, w / 2, h / 2, w * 0.49, '#2c2f33'); ring(ctx, w / 2, h / 2, w * 0.44, w * 0.015, '#e9e9e6');
      ctx.strokeStyle = '#e9e9e6'; ctx.lineWidth = w * 0.035; // scissors
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(w * (0.5 - s * 0.1), h * 0.2); ctx.lineTo(w * (0.5 + s * 0.07), h * 0.62); ctx.stroke(); ring(ctx, w * (0.5 + s * 0.09), h * 0.7, w * 0.055, w * 0.025, '#e9e9e6'); }
    },
  },
  rock: {
    front: (ctx, w, h) => { // fills the head of its arch
      ctx.fillStyle = '#25262a'; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h * 0.62); ctx.quadraticCurveTo(w * 0.08, h * 0.2, w / 2, 0); ctx.quadraticCurveTo(w * 0.92, h * 0.2, w, h * 0.62); ctx.lineTo(w, h); ctx.fill();
      line(ctx, 'ROCK &', w / 2, h * 0.42, w * 0.56, h * 0.26, { font: SLAB, weight: 900 }); line(ctx, "REILLY'S", w / 2, h * 0.75, w * 0.84, h * 0.32, { font: SLAB, weight: 900 });
    },
    blade: (ctx, w, h) => { disc(ctx, w / 2, h / 2, w * 0.49, '#1c1d20'); ring(ctx, w / 2, h / 2, w * 0.43, w * 0.025, '#eceae4'); line(ctx, 'R&R', w / 2, h / 2, w * 0.6, h * 0.34, { font: SLAB, weight: 900, color: '#eceae4' }); },
  },
  gnc: { front: words('GNC', { weight: 900, color: '#d9202a', fat: 0.08 }), blade: (ctx, w, h) => { fill(ctx, w, h, '#f5f4f1'); line(ctx, 'GNC', w / 2, h * 0.44, w * 0.76, h * 0.32, { weight: 900, color: '#c8202c', fat: 0.05 }); line(ctx, 'LIVE WELL', w / 2, h * 0.68, w * 0.6, h * 0.11, { color: '#77787b' }); } },
  starbucks: {
    front: words('STARBUCKS', { font: ROUND, weight: 900, fat: 0.05 }),
    blade: (ctx, w, h) => { disc(ctx, w / 2, h / 2, w * 0.49, '#00704a'); ring(ctx, w / 2, h / 2, w * 0.42, w * 0.02, '#fff'); ctx.fillStyle = '#fff'; ctx.fillRect(w * 0.32, h * 0.4, w * 0.3, h * 0.28); ring(ctx, w * 0.63, h * 0.52, w * 0.07, w * 0.035, '#fff'); for (const x of [0.38, 0.47, 0.56]) ctx.fillRect(w * x, h * 0.24, w * 0.025, h * 0.11); },
  },
  nail: { front: words('Simply Nail Bar', { font: SERIF, weight: 600, style: 'italic', color: '#e4e6e4' }), blade: board('#5d6a70', ['Simply', 'Nail Bar'], { font: SERIF, weight: 500, color: '#eef0ee' }) },
  nailPlus: { front: words('Simply Nail Bar +', { font: SERIF, weight: 600, style: 'italic', color: '#e4e6e4' }), blade: board('#5d6a70', ['Simply', 'Nail Bar +'], { font: SERIF, weight: 500, color: '#eef0ee' }) },
  jimmy: {
    front: (ctx, w, h) => { line(ctx, 'JJ', w * 0.15, h / 2, w * 0.24, h * 0.95, { font: SLAB, weight: 900, color: '#d8242c', fat: 0.06 }); line(ctx, 'JIMMY', w * 0.63, h * 0.27, w * 0.66, h * 0.5, { font: SLAB, weight: 900 }); line(ctx, "JOHN'S", w * 0.63, h * 0.75, w * 0.68, h * 0.5, { font: SLAB, weight: 900 }); },
    blade: (ctx, w, h) => { disc(ctx, w / 2, h / 2, w * 0.49, '#19191b'); ring(ctx, w / 2, h / 2, w * 0.42, w * 0.03, '#eceae5'); disc(ctx, w / 2, h / 2, w * 0.3, '#d8242c'); line(ctx, 'JJ', w / 2, h / 2, w * 0.34, h * 0.36, { font: SLAB, weight: 900 }); },
  },
  cava: { front: words('CAVA', { font: ROUND, weight: 600, spacing: 1 }), blade: board('#1b1b1d', ['CAVA'], { font: ROUND, weight: 600 }) },
  bruxie: { front: words('BRUXIE', { font: SLAB, weight: 900 }), blade: round('#1f2022', ['BRUXIE'], { font: SLAB, weight: 900, color: '#f2c14e' }, '#f2c14e') },
  giardino: { front: words('Il Giardino', { font: SCRIPT, weight: 700, fat: 0.02 }), blade: round('#eef2ea', ['Il', 'Giardino'], { font: SCRIPT, color: '#2f6b46' }, '#2f6b46') },
  bank: { front: words('BANK OF AMERICA', { weight: 700 }), blade: (ctx, w, h) => { fill(ctx, w, h, '#f5f4f1'); for (let i = 0; i < 3; i++) { ctx.fillStyle = i === 1 ? '#c8202c' : '#1d3c78'; ctx.save(); ctx.translate(w * 0.5, h * (0.26 + i * 0.09)); ctx.transform(1, 0, -0.6, 1, 0, 0); ctx.fillRect(-w * 0.2, 0, w * 0.4, h * 0.055); ctx.restore(); } line(ctx, 'BANK OF', w / 2, h * 0.67, w * 0.7, h * 0.12, { color: '#1d3c78' }); line(ctx, 'AMERICA', w / 2, h * 0.82, w * 0.76, h * 0.12, { color: '#1d3c78' }); } },
  cobbler: { front: words('Village Cobbler', { font: SERIF, weight: 700 }), blade: board('#f3efe6', ['Village', 'Cobbler'], { font: SERIF, color: '#5a3a22' }) },
  trader: { front: (ctx, w, h) => { fill(ctx, w, h, '#e9e3d5'); ctx.strokeStyle = '#b9b09c'; ctx.lineWidth = h * 0.03; ctx.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9); line(ctx, "TRADER JOE'S", w / 2, h / 2, w * 0.89, h * 0.68, { font: SLAB, weight: 900, color: '#c8262c', fat: 0.05 }); }, blade: board('#a3222a', ['TRADER', "JOE'S"], { font: SLAB, weight: 900 }) },
  lagree: {
    front: (ctx, w, h) => { fill(ctx, w, h, '#d6c6a6'); ctx.strokeStyle = '#b3a383'; ctx.lineWidth = h * 0.03; ctx.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9); ctx.strokeStyle = '#2f7fc0'; ctx.lineWidth = h * 0.11; ctx.beginPath(); ctx.arc(w / 2, h / 2, h * 0.3, 0.7, Math.PI * 2 - 0.7); ctx.stroke(); line(ctx, 'LIVE LAGREE', w / 2, h / 2, w * 0.7, h * 0.17, { font: ROUND, color: '#2b2b2d', spacing: 1 }); },
    blade: (ctx, w, h) => { fill(ctx, w, h, '#eeebe3'); ctx.strokeStyle = '#2f7fc0'; ctx.lineWidth = h * 0.09; ctx.beginPath(); ctx.arc(w / 2, h / 2, h * 0.26, 0.7, Math.PI * 2 - 0.7); ctx.stroke(); line(ctx, 'LIVE LAGREE', w / 2, h / 2, w * 0.84, h * 0.13, { font: ROUND, color: '#2b2b2d' }); },
  },
  corepower: { front: (ctx, w, h) => { line(ctx, 'c  repower', w * 0.5, h * 0.34, w * 0.96, h * 0.6, { font: ROUND, weight: 500, spacing: 0 }); ring(ctx, w * 0.185, h * 0.4, h * 0.13, h * 0.09, '#f09a3a'); line(ctx, 'YOGA', w * 0.78, h * 0.82, w * 0.4, h * 0.3, { font: ROUND, color: '#f0803a', spacing: 1 }); }, blade: board('#2c2f33', ['corepower', 'YOGA'], { font: ROUND, color: '#f3a04e' }) },
  target: { front: (ctx, w, h) => { bullseye(ctx, h / 2, h / 2, h * 0.46); line(ctx, 'target', h + (w - h) / 2, h / 2, w - h * 1.1, h * 0.86, { weight: 800, color: '#e02020' }); }, blade: (ctx, w, h) => bullseye(ctx, w / 2, h / 2, w * 0.49, '#cc1111', '#2a2a2c'), big: (ctx, w, h) => bullseye(ctx, w / 2, h / 2, w * 0.49, '#d8322b', '#dccdae') },
};

// Inside the two markets (made up; see village-markets.js)
export const INSIDE_ART = {
  mural: (ctx, w, h) => { // a sunset over campus: palms, a tower and the sun
    const sky = ctx.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#e9785a'); sky.addColorStop(0.6, '#f6c06a'); sky.addColorStop(1, '#f7e0a6'); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    disc(ctx, w * 0.5, h * 0.8, h * 0.34, '#fbeec2'); ctx.fillStyle = '#7d2f2a'; ctx.fillRect(0, h * 0.82, w, h * 0.18);
    for (const [x, tall] of [[0.06, 0.6], [0.13, 0.48], [0.24, 0.66], [0.36, 0.5], [0.66, 0.6], [0.78, 0.5], [0.87, 0.68], [0.95, 0.52]]) {
      ctx.strokeStyle = '#3d2b2b'; ctx.lineWidth = h * 0.018; ctx.beginPath(); ctx.moveTo(w * x, h * 0.84); ctx.lineTo(w * x + h * 0.03, h * (0.84 - tall)); ctx.stroke();
      for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(w * x + h * 0.03 + Math.cos(i * 0.9) * h * 0.07, h * (0.86 - tall), h * 0.075, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke(); }
    }
    ctx.fillStyle = '#5b2320'; ctx.fillRect(w * 0.545, h * 0.3, h * 0.13, h * 0.56); ctx.beginPath(); ctx.moveTo(w * 0.545, h * 0.31); ctx.lineTo(w * 0.545 + h * 0.065, h * 0.08); ctx.lineTo(w * 0.545 + h * 0.13, h * 0.31); ctx.fill();
  },
  redWall: (ctx, w, h) => { fill(ctx, w, h, '#c4161c'); for (let i = 0; i < 9; i++) bullseye(ctx, w * ((i + 0.5) / 9), h / 2, h * (i % 2 ? 0.2 : 0.32), '#fff', '#c4161c'); },
};
