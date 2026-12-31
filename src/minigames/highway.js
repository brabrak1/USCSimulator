// The notes on their way: lanes running toward the player, drawn on one canvas
// at the bottom of the screen, with the keys to press at the near end.
const CSS = `
  .mg-lanes { position: fixed; left: 50%; bottom: 0; transform: translateX(-50%); width: min(560px, 100vw); height: min(56vh, 480px); z-index: 7; touch-action: none; }
  .mg-lanes canvas { width: 100%; height: 100%; display: block; }
  .mg-quit { position: fixed; right: 16px; bottom: 34px; z-index: 8; padding: 7px 13px; border-radius: 999px; }
  .mg-lanes[hidden], .mg-quit[hidden] { display: none; }
`;
const COLORS = ['#FFCC00', '#E5483F', '#FFF3D0', '#FF8A3D'];
const AHEAD = 1.9; // seconds of notes in view
const NEAR_Y = 0.83; // where the keys are, as a share of the height

export function createHighway({ root, onLane, onQuit }) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const box = document.createElement('div');
  box.className = 'mg-lanes'; box.hidden = true;
  const canvas = box.appendChild(document.createElement('canvas')), ctx = canvas.getContext('2d');
  const quit = document.createElement('button');
  quit.type = 'button'; quit.className = 'mg-quit hud-glass hud-glass-button'; quit.innerHTML = '<kbd>X</kbd> Leave the band'; quit.hidden = true;
  root.append(box, quit);
  quit.addEventListener('pointerdown', (event) => { event.preventDefault(); onQuit(); });
  let keys = [], word = null;
  const lit = []; // per lane: { left, color } of the last press
  box.addEventListener('pointerdown', (event) => { // tapping a lane is its key
    event.preventDefault();
    const r = box.getBoundingClientRect(), lane = Math.floor(((event.clientX - r.left) / r.width - 0.08) / 0.84 * keys.length);
    if (lane >= 0 && lane < keys.length) onLane(lane);
  });
  function size() {
    const d = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(box.clientWidth * d), h = Math.round(box.clientHeight * d);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    return d;
  }
  return {
    show(level) { keys = level.keys; lit.length = 0; for (const _ of keys) lit.push({ left: 0, color: '#fff' }); word = null; box.hidden = quit.hidden = false; },
    hide() { box.hidden = quit.hidden = true; },
    flash(lane, result) {
      lit[lane] = { left: 0.18, color: result === 'wrong' ? '#777' : result === 'perfect' ? '#fff' : COLORS[lane] };
      this.say(result === 'perfect' ? 'PERFECT' : result === 'good' ? 'Good' : 'HONK', result === 'perfect' ? '#FFCC00' : result === 'good' ? '#fff' : '#FF8E84');
    },
    say(text, color = '#fff') { word = { text, color, left: 0.45 }; },
    // t: song time; chart: rhythm.js; count: the count-in number, or null
    draw(dt, t, chart, { combo, score, count = null }) {
      const d = size(), W = canvas.width, H = canvas.height, n = keys.length;
      ctx.clearRect(0, 0, W, H);
      const far = H * 0.04, near = H * NEAR_Y;
      // depth 0 = at the keys, 1 = the far end: farther notes are closer together and smaller
      const y = (depth) => { const k = 1 / (1 + depth * 2.2), k1 = 1 / 3.2; return far + (near - far) * ((k - k1) / (1 - k1)); };
      const half = (yy) => W * (0.17 + 0.25 * ((yy - far) / (near - far)));
      const x = (lane, yy) => W / 2 + (lane / n * 2 - 1) * half(yy);
      const end = H * 0.97;
      ctx.beginPath(); ctx.moveTo(x(0, far), far); ctx.lineTo(x(n, far), far); ctx.lineTo(x(n, end), end); ctx.lineTo(x(0, end), end); ctx.closePath();
      const shade = ctx.createLinearGradient(0, far, 0, end); shade.addColorStop(0, 'rgba(40,4,8,.25)'); shade.addColorStop(0.3, 'rgba(48,5,10,.8)'); shade.addColorStop(1, 'rgba(24,3,6,.92)');
      ctx.fillStyle = shade; ctx.fill();
      ctx.lineWidth = 1.5 * d;
      for (let i = 0; i <= n; i++) { ctx.strokeStyle = i === 0 || i === n ? '#FFCC00' : 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.moveTo(x(i, far), far); ctx.lineTo(x(i, end), end); ctx.stroke(); }
      // The keys
      const r = Math.min(half(near) / n * 0.72, H * 0.075);
      keys.forEach((key, i) => {
        const cx = (x(i, near) + x(i + 1, near)) / 2, l = lit[i];
        l.left = Math.max(0, l.left - dt);
        ctx.beginPath(); ctx.ellipse(cx, near, r, r * 0.62, 0, 0, 7);
        ctx.fillStyle = l.left ? l.color : 'rgba(0,0,0,.55)'; ctx.fill();
        ctx.strokeStyle = COLORS[i]; ctx.lineWidth = 3 * d; ctx.stroke();
        ctx.fillStyle = l.left ? '#111' : '#fff'; ctx.font = `800 ${r * 0.72}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(key, cx, near + r * 0.03);
      });
      // The notes, far ones first
      for (let i = chart.length - 1; i >= 0; i--) {
        const note = chart[i], depth = (note.t - t) / AHEAD;
        if (depth > 1 || depth < -0.12 || note.result === 'perfect' || note.result === 'good') continue;
        const yy = depth >= 0 ? y(depth) : near - depth * H * 1.1, size = half(yy) / n * 0.7, cx = (x(note.lane, yy) + x(note.lane + 1, yy)) / 2;
        ctx.globalAlpha = Math.min(1, (1 - depth) * 5) * (note.result === 'missed' ? 0.3 : 1);
        ctx.beginPath(); ctx.ellipse(cx, yy, size, size * 0.5, 0, 0, 7); ctx.fillStyle = COLORS[note.lane]; ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx, yy - size * 0.1, size * 0.55, size * 0.25, 0, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 6 * d;
      if (count !== null) { ctx.fillStyle = '#FFCC00'; ctx.font = `900 ${H * 0.24}px Georgia, serif`; ctx.fillText(count, W / 2, H * 0.42); }
      if (word && (word.left -= dt) > 0) { ctx.globalAlpha = Math.min(1, word.left * 5); ctx.fillStyle = word.color; ctx.font = `900 ${H * 0.075}px system-ui, sans-serif`; ctx.fillText(word.text, W / 2, H * 0.58); ctx.globalAlpha = 1; }
      ctx.shadowBlur = 0;
      // Score and run, each on a dark tag so they read against the band
      const tag = (text, left, color) => {
        ctx.font = `750 ${15 * d}px system-ui, sans-serif`;
        const w = ctx.measureText(text).width + 22 * d, h = 28 * d, x0 = left ? W * 0.01 : W * 0.99 - w;
        ctx.fillStyle = 'rgba(20,20,24,.82)'; ctx.beginPath(); ctx.roundRect(x0, H * 0.02, w, h, h / 2); ctx.fill();
        ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(text, x0 + w / 2, H * 0.02 + h * 0.53);
      };
      tag(score.toLocaleString('en-US'), true, '#fff');
      if (combo > 2) tag(`${combo} in a row`, false, '#FFCC00');
    },
  };
}
