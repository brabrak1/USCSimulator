// The starting map: after "Explore campus", a full-screen, top-down map of
// USC and the streets round it asks "Where would you like to begin?". Drag
// to move it, scroll or pinch (or + and -) to zoom, click to start there.
// A click that is not a drag is a choice: spawn.js checks it against the real
// world (snapping to good ground a few meters away when it can) and the map
// closes onto that spot; a spot that cannot be used gets a message instead.
// Drawn on a 2D canvas from the same map data as the corner map, in its
// colors, with names from start-map-labels.js. The playable area is lit; the
// surroundings are dimmed but shown, for bearings. Online, other players
// already exploring are shown as dots (setPlayers, from the server; no figures).
import { GOLD, CARDINAL } from '../config.js';
import { CREDITS } from '../credits.js';

const PLAYER_DOT = '#3FD8F2'; // other players: a cyan dot (the chosen spot is a cardinal and gold pin)
const COLORS = { ground: '#2A313B', lawn: '#4B7A47', plaza: '#756F62', water: '#4E8FC4', road: '#8E939B', path: '#CFC7B2', building: '#B4553F', edge: '#6B2D20', residence: '#9CC8F0' };
const DRAG = 5; // pixels a press must move to count as a drag, not a click
const MIN_SCALE = 0.12, MAX_SCALE = 6; // pixels per meter
const ROOM = 900; // meters round the playable area the map may be moved to

// Resolves once the element's opacity has actually reached `target` (the fade may run late on a busy page:
// waiting on the real opacity, not a timer, means nothing is uncovered before the cover is complete)
function opacityReached(element, target) {
  return new Promise((resolve) => {
    const look = () => (Math.abs(parseFloat(getComputedStyle(element).opacity) - target) < 0.001 ? resolve() : requestAnimationFrame(look));
    requestAnimationFrame(look);
  });
}

const CSS = `
  .start-map { position: fixed; inset: 0; z-index: 20; background: ${COLORS.ground}; opacity: 0; transition: opacity .45s ease;
    font-family: system-ui, sans-serif; color: #F7EFE4; user-select: none; }
  .start-map.on { opacity: 1; }
  .start-map canvas { position: absolute; inset: 0; width: 100%; height: 100%; cursor: crosshair; touch-action: none; }
  .start-map canvas.grab { cursor: grabbing; }
  .start-map .head { position: absolute; left: 50%; top: 18px; transform: translateX(-50%); padding: 14px 30px 13px; text-align: center;
    background: rgba(58,10,14,.78); border: 1px solid rgba(247,239,228,.3); border-bottom: 2px solid ${GOLD}; border-radius: 14px;
    -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); pointer-events: none; box-shadow: 0 6px 24px rgba(0,0,0,.35); }
  .start-map h1 { margin: 0; font-weight: 300; font-size: clamp(18px, 2.6vw, 26px); letter-spacing: .12em; }
  .start-map .sub { margin: 6px 0 0; font-size: 12px; letter-spacing: .08em; opacity: .82; }
  .start-map .tip { position: absolute; left: 0; top: 0; padding: 6px 10px 7px; border-radius: 8px; pointer-events: none; white-space: nowrap;
    background: rgba(16,18,24,.88); border: 1px solid rgba(255,255,255,.2); font: 600 13px system-ui, sans-serif; color: #fff; transform: translate(14px, 14px); }
  .start-map .tip small { display: block; margin-top: 2px; font-weight: 600; font-size: 12px; }
  .start-map .tip .good { color: #ffe066; } .start-map .tip .bad { color: #ff9a8a; }
  .start-map .toast { position: absolute; left: 50%; bottom: 34px; transform: translateX(-50%); max-width: min(560px, calc(100vw - 40px)); padding: 10px 18px;
    background: rgba(16,18,24,.9); border: 1px solid rgba(255,255,255,.2); border-bottom: 2px solid ${CARDINAL}; border-radius: 10px;
    font: 600 14px system-ui, sans-serif; color: #fff; text-align: center; pointer-events: none; }
  .start-map .zoom { position: absolute; right: 18px; bottom: 34px; display: flex; flex-direction: column; gap: 6px; }
  .start-map .zoom button { width: 38px; height: 38px; border-radius: 10px; border: 1px solid rgba(255,255,255,.35); background: rgba(16,18,24,.82);
    color: #fff; font: 600 20px/1 system-ui, sans-serif; cursor: pointer; }
  .start-map .zoom button.fit { font-size: 15px; }
  .start-map .zoom button:hover { background: rgba(70,20,24,.9); }
  .start-map button:focus-visible { outline: 2px solid ${GOLD}; outline-offset: 2px; }
  .start-map .legend { position: absolute; left: 18px; bottom: 34px; padding: 10px 14px; border-radius: 10px; background: rgba(16,18,24,.82);
    border: 1px solid rgba(255,255,255,.2); font: 600 12px system-ui, sans-serif; display: grid; grid-template-columns: auto auto; gap: 5px 16px; pointer-events: none; }
  .start-map .legend span { display: flex; align-items: center; gap: 7px; }
  .start-map .legend i { display: inline-block; width: 14px; height: 10px; border-radius: 3px; }
  .start-map .legend i.line { height: 4px; border-radius: 2px; }
  .start-map .legend i.edge { background: none; border: 2px dashed ${GOLD}; height: 8px; width: 12px; }
  .start-map .legend i.dot { width: 10px; height: 10px; margin: 0 2px; border-radius: 50%; background: ${PLAYER_DOT}; box-shadow: 0 0 0 1.5px #0B1418, 0 0 0 3px rgba(255,255,255,.7); }
  .start-map .legend .players small { font-weight: 600; opacity: .7; }
  .start-map .loading { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); font-size: 12px; letter-spacing: .28em; text-transform: uppercase; opacity: .8; }
  .start-map .credit { position: absolute; right: 70px; bottom: 8px; font-size: 10.5px; opacity: .6; pointer-events: none; }
`;

// check(x, z): spawn.js find() -> { ok, x, z, y, snapped } or { ok: false, message, name? }
// nameAt(x, z): the name of the building or place at a point, or null; onChoose(spot)
export function createStartMap({ bounds, check, nameAt = () => null, onChoose }) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const root = document.createElement('div');
  root.className = 'start-map';
  root.hidden = true;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-labelledby', 'start-map-title');
  root.innerHTML = `
    <canvas tabindex="0" aria-label="Map of the USC campus: click a spot to begin there"></canvas>
    <div class="head"><h1 id="start-map-title">Where would you like to begin?</h1>
      <p class="sub">Click open ground to start there · Drag to move the map · Scroll or pinch to zoom</p></div>
    <div class="legend">
      <span><i style="background:${COLORS.building}"></i>Building</span><span><i style="background:${COLORS.residence}"></i>Residence hall (name)</span>
      <span><i style="background:${COLORS.lawn}"></i>Lawn or park</span><span><i style="background:${COLORS.plaza}"></i>Plaza</span>
      <span><i class="line" style="background:${COLORS.road}"></i>Street</span><span><i class="line" style="background:${COLORS.path}"></i>Path</span>
      <span><i class="edge"></i>Playable area</span><span class="players" hidden><i class="dot"></i>Online players <small></small></span>
    </div>
    <div class="zoom"><button type="button" data-do="in" aria-label="Zoom in" title="Zoom in (+)">+</button><button type="button" data-do="out" aria-label="Zoom out" title="Zoom out (-)">&minus;</button><button type="button" class="fit" data-do="fit" aria-label="Show the whole campus" title="Whole campus (0)">&#10530;</button></div>
    <div class="tip" hidden></div><div class="toast" role="status" hidden></div>
    <div class="loading">Loading the map</div>
    <div class="credit">${CREDITS.filter((c) => c.mapText).map((c) => escape(c.mapText)).join(' · ')}</div>`;
  document.body.appendChild(root);
  const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
  const tip = root.querySelector('.tip'), toast = root.querySelector('.toast'), loading = root.querySelector('.loading');
  const playersKey = root.querySelector('.legend .players'), playersNote = playersKey.querySelector('small');

  let features = null, labels = null;
  let cx = (bounds.minX + bounds.maxX) / 2, cz = (bounds.minZ + bounds.maxZ) / 2, scale = 0.5;
  let width = 0, height = 0, density = 1, open = false, chosen = null, busy = false;
  let hover = null, frameWanted = false, toastTimer = 0;
  let players = null; // other players on campus [{ n, x, z }] (online), or null (offline: no dots)
  const widths = new Map(); // text widths, measured once per font and text

  const toScreen = (x, z) => [(x - cx) * scale + width / 2, (z - cz) * scale + height / 2];
  const toWorld = (sx, sy) => [(sx - width / 2) / scale + cx, (sy - height / 2) / scale + cz];

  function resize() {
    density = Math.min(window.devicePixelRatio || 1, 2);
    width = root.clientWidth || window.innerWidth; height = root.clientHeight || window.innerHeight;
    canvas.width = Math.round(width * density); canvas.height = Math.round(height * density);
    redraw();
  }
  function fit() {
    const pad = 70;
    scale = Math.min((width - pad * 2) / (bounds.maxX - bounds.minX), (height - pad * 2 - 90) / (bounds.maxZ - bounds.minZ));
    scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale));
    cx = (bounds.minX + bounds.maxX) / 2; cz = (bounds.minZ + bounds.maxZ) / 2 - 45 / scale; // a little room for the title
    clampView(); redraw();
  }
  function clampView() {
    cx = Math.max(bounds.minX - ROOM, Math.min(bounds.maxX + ROOM, cx));
    cz = Math.max(bounds.minZ - ROOM, Math.min(bounds.maxZ + ROOM, cz));
  }
  function zoomAt(factor, sx = width / 2, sy = height / 2) {
    const [wx, wz] = toWorld(sx, sy);
    scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale * factor));
    cx = wx - (sx - width / 2) / scale; cz = wz - (sy - height / 2) / scale;
    clampView(); redraw();
  }
  function redraw() { if (!frameWanted && open) { frameWanted = true; requestAnimationFrame(draw); } }

  // ---------- drawing ----------
  function draw() {
    frameWanted = false;
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.fillStyle = COLORS.ground;
    ctx.fillRect(0, 0, width, height);
    if (!features) return;
    const [x0, z0] = toWorld(0, 0), [x1, z1] = toWorld(width, height);
    const seen = (f) => f.x1 > x0 && f.x0 < x1 && f.z1 > z0 && f.z0 < z1;
    const trace = (part) => { for (let i = 0; i < part.length; i += 2) { const sx = (part[i] - cx) * scale + width / 2, sy = (part[i + 1] - cz) * scale + height / 2; if (i) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy); } };
    const fill = (list, color) => { ctx.fillStyle = color; ctx.beginPath(); for (const f of list) if (seen(f)) for (const part of f.parts) { trace(part); ctx.closePath(); } ctx.fill('evenodd'); };
    const stroke = (list, color, widen, least) => {
      ctx.strokeStyle = color; ctx.lineCap = ctx.lineJoin = 'round';
      const byWidth = new Map();
      for (const f of list) if (seen(f)) { if (!byWidth.has(f.width)) byWidth.set(f.width, []); byWidth.get(f.width).push(f); }
      for (const [w, group] of byWidth) { ctx.lineWidth = Math.max(least, w * scale * widen); ctx.beginPath(); for (const f of group) trace(f.parts[0]); ctx.stroke(); }
    };
    fill(features.lawns, COLORS.lawn);
    fill(features.plazas, COLORS.plaza);
    fill(features.water, COLORS.water);
    stroke(features.roads, COLORS.road, 1, 1.6);
    if (scale > 0.3) stroke(features.paths, COLORS.path, 0.55, 0.8);
    fill(features.buildings, COLORS.building);
    if (scale > 0.6) { ctx.strokeStyle = COLORS.edge; ctx.lineWidth = 1; ctx.beginPath(); for (const f of features.buildings) if (seen(f)) for (const part of f.parts) { trace(part); ctx.closePath(); } ctx.stroke(); }

    // The surroundings dimmed, the playable area outlined
    const [bx0, bz0] = toScreen(bounds.minX, bounds.minZ), [bx1, bz1] = toScreen(bounds.maxX, bounds.maxZ);
    ctx.fillStyle = 'rgba(8,10,14,.55)';
    ctx.beginPath(); ctx.rect(0, 0, width, height); ctx.rect(bx0, bz0, bx1 - bx0, bz1 - bz0); ctx.fill('evenodd');
    ctx.setLineDash([9, 6]); ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.strokeRect(bx0, bz0, bx1 - bx0, bz1 - bz0); ctx.setLineDash([]);
    drawLabels();
    // North
    ctx.save(); ctx.translate(width - 44, 120);
    ctx.fillStyle = 'rgba(16,18,24,.85)'; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = GOLD; ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('N', 0, 1);
    ctx.restore();
    drawPlayers();
    // Scale bar
    const meters = [50, 100, 200, 500, 1000].find((m) => m * scale >= 70) ?? 1000;
    ctx.fillStyle = '#F7EFE4'; ctx.fillRect(width - 70 - meters * scale, height - 22, meters * scale, 3);
    ctx.font = '600 11px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText(meters >= 1000 ? '1 km' : `${meters} m`, width - 70, height - 26);
    // The spot chosen (or pointed at)
    if (chosen) pin(chosen.x, chosen.z, 1);
    else if (hover?.spot) pin(hover.spot.x, hover.spot.z, hover.spot.ok ? 0.55 : 0);
  }

  // Other players: the same size on screen at any zoom, under the chosen spot's pin
  function drawPlayers() {
    if (!players?.length) return;
    ctx.beginPath();
    for (const p of players) {
      const [sx, sy] = toScreen(p.x, p.z);
      if (sx < -8 || sx > width + 8 || sy < -8 || sy > height + 8) continue;
      ctx.moveTo(sx + 5, sy); ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    }
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke(); // a pale halo, then a dark ring: seen on any ground
    ctx.lineWidth = 3; ctx.strokeStyle = '#0B1418'; ctx.stroke();
    ctx.fillStyle = PLAYER_DOT; ctx.fill();
  }

  function pin(x, z, strength) {
    const [sx, sy] = toScreen(x, z);
    if (strength === 0) {
      ctx.strokeStyle = '#ff7a66'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx - 6, sy - 6); ctx.lineTo(sx + 6, sy + 6); ctx.moveTo(sx + 6, sy - 6); ctx.lineTo(sx - 6, sy + 6); ctx.stroke();
      return;
    }
    ctx.globalAlpha = strength;
    ctx.fillStyle = CARDINAL; ctx.strokeStyle = '#14161B'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 8, sy - 16); ctx.arc(sx, sy - 20, 9, Math.PI * 0.8, Math.PI * 0.2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(sx, sy - 20, 4, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  const textWidth = (text, font) => { const key = `${font}|${text}`; if (!widths.has(key)) { ctx.font = font; widths.set(key, ctx.measureText(text).width); } return widths.get(key); };
  function drawLabels() {
    const taken = [];
    const free = (box) => { for (const b of taken) if (box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]) return false; taken.push(box); return true; };
    const halo = (text, x, y) => { ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(14,16,20,.9)'; ctx.lineJoin = 'round'; ctx.strokeText(text, x, y); ctx.fillText(text, x, y); };
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // Places, most important first
    const list = labels.places.filter((p) => {
      const [sx, sy] = toScreen(p.x, p.z);
      if (sx < -100 || sx > width + 100 || sy < -30 || sy > height + 30) return false;
      if (p.major) return true;
      if (p.kind === 'area') return scale > 0.35 && p.area * scale * scale > 900;
      return p.area * scale * scale > 1400 || (p.landmark && scale > 0.25) || (p.rank >= 3 && scale > 0.42) || scale > 1.6;
    }).sort((a, b) => b.rank - a.rank || b.area - a.area);
    for (const p of list) {
      const [sx, sy] = toScreen(p.x, p.z);
      const font = p.major ? '700 16px system-ui, sans-serif' : p.kind === 'area' ? 'italic 600 12px system-ui, sans-serif' : p.rank >= 3 ? '700 12px system-ui, sans-serif' : '600 11.5px system-ui, sans-serif';
      const w = textWidth(p.text, font), h = p.major ? 18 : 14;
      // Where it fits: on its place, or (crowded) a little above or below; a big area's name may go farther
      const shifts = p.kind === 'area' ? [0, -1.6, 1.6, -3.2, 3.2] : [0, -1.1, 1.1];
      const at = shifts.map((k) => sy + k * h).find((y) => free([sx - w / 2 - 3, y - h / 2 - 2, sx + w / 2 + 3, y + h / 2 + 2]));
      if (at === undefined) continue;
      ctx.font = font;
      ctx.fillStyle = p.major ? GOLD : p.kind === 'area' ? '#CFEFC4' : p.kind === 'residence' ? COLORS.residence : '#FFFFFF';
      halo(p.text, sx, at);
    }
    // Streets: along the longest fairly straight stretch in view
    for (const street of labels.streets) {
      if (street.rank < (scale > 1.2 ? 1 : scale > 0.45 ? 2 : 3)) continue;
      const font = `italic 600 ${street.rank >= 3 ? 12 : 11}px system-ui, sans-serif`, w = textWidth(street.text, font);
      let best = null;
      for (const part of street.parts) {
        let run = null;
        for (let i = 1; i < part.length; i++) {
          const [ax, ay] = toScreen(part[i - 1].x, part[i - 1].z), [bx, by] = toScreen(part[i].x, part[i].z);
          const angle = Math.atan2(by - ay, bx - ax), length = Math.hypot(bx - ax, by - ay);
          if (run && Math.abs(Math.atan2(Math.sin(angle - run.angle), Math.cos(angle - run.angle))) < 0.18) { run.length += length; run.bx = bx; run.by = by; }
          else run = { ax, ay, bx, by, angle, length };
          const mx = (run.ax + run.bx) / 2, my = (run.ay + run.by) / 2;
          if (run.length > w + 24 && mx > 20 && mx < width - 20 && my > 20 && my < height - 20 && (!best || run.length > best.length)) best = { ...run };
        }
      }
      if (!best) continue;
      let angle = Math.atan2(best.by - best.ay, best.bx - best.ax);
      if (angle > Math.PI / 2) angle -= Math.PI; else if (angle < -Math.PI / 2) angle += Math.PI;
      const mx = (best.ax + best.bx) / 2, my = (best.ay + best.by) / 2;
      const reach = (Math.abs(Math.cos(angle)) * w + Math.abs(Math.sin(angle)) * 12) / 2, tall = (Math.abs(Math.sin(angle)) * w + Math.abs(Math.cos(angle)) * 12) / 2;
      if (!free([mx - reach, my - tall, mx + reach, my + tall])) continue;
      ctx.save(); ctx.translate(mx, my); ctx.rotate(angle);
      ctx.font = font; ctx.fillStyle = '#E9E4D6'; halo(street.text, 0, 0);
      ctx.restore();
    }
  }

  // ---------- pointing, dragging, choosing ----------
  let press = null;
  canvas.addEventListener('pointerdown', (event) => {
    if (busy || event.button !== 0) return;
    press = { x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY, dragged: false, id: event.pointerId };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (busy) return;
    if (press) {
      if (!press.dragged && Math.hypot(event.clientX - press.x, event.clientY - press.y) > DRAG) { press.dragged = true; canvas.classList.add('grab'); tip.hidden = true; hover = null; }
      if (press.dragged) { cx -= (event.clientX - press.lastX) / scale; cz -= (event.clientY - press.lastY) / scale; clampView(); redraw(); }
      press.lastX = event.clientX; press.lastY = event.clientY;
      return;
    }
    point(event.clientX, event.clientY);
  });
  const release = (event) => {
    if (!press) return;
    const was = press; press = null;
    canvas.classList.remove('grab');
    if (event.type === 'pointerup' && !was.dragged) choose(...toWorld(event.clientX - root.getBoundingClientRect().left, event.clientY - root.getBoundingClientRect().top));
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', () => { if (!press) { tip.hidden = true; hover = null; redraw(); } });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    if (busy) return;
    const rect = root.getBoundingClientRect();
    zoomAt(Math.exp(-event.deltaY * 0.0015 * (event.ctrlKey ? 4 : 1)), event.clientX - rect.left, event.clientY - rect.top);
  }, { passive: false });
  root.addEventListener('keydown', (event) => {
    if (busy) return;
    const step = 80 / scale, keys = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (keys[event.key]) { cx += keys[event.key][0]; cz += keys[event.key][1]; clampView(); redraw(); event.preventDefault(); }
    else if (event.key === '+' || event.key === '=') zoomAt(1.4);
    else if (event.key === '-' || event.key === '_') zoomAt(1 / 1.4);
    else if (event.key === '0') fit();
    else return;
    event.stopPropagation();
  });
  root.querySelector('.zoom').addEventListener('click', (event) => {
    const action = event.target.closest('button')?.dataset.do;
    if (busy || !action) return;
    if (action === 'in') zoomAt(1.5); else if (action === 'out') zoomAt(1 / 1.5); else fit();
  });

  // The pointer over the map: what is there, and whether a start there works
  function point(clientX, clientY) {
    if (!features) return;
    const rect = root.getBoundingClientRect(), sx = clientX - rect.left, sy = clientY - rect.top;
    const [x, z] = toWorld(sx, sy);
    const spot = check(x, z);
    const name = nameAt(x, z);
    hover = { spot: spot.ok ? spot : { ok: false, x, z } };
    tip.hidden = false;
    tip.style.left = `${sx}px`; tip.style.top = `${sy}px`;
    tip.style.transform = `translate(${sx > width - 260 ? 'calc(-100% - 14px)' : '14px'}, ${sy > height - 80 ? 'calc(-100% - 14px)' : '14px'})`;
    const status = spot.ok ? `<small class="good">${spot.snapped ? 'Click to start just beside this spot' : 'Click to start here'}</small>` : `<small class="bad">${shortReason(spot)}</small>`;
    tip.innerHTML = `${escape(name ?? (spot.ok ? 'Open ground' : spot.why === 'outside' ? 'Outside the playable area' : 'Here'))}${status}`;
    redraw();
  }

  function choose(x, z) {
    if (!features || busy) return;
    const spot = check(x, z);
    if (!spot.ok) { say(spot.message); return; }
    chosen = spot; busy = true; tip.hidden = true; toast.hidden = true;
    redraw();
    onChoose(spot); // the map stays up (with the pin) until the world behind it is ready (main.js, deploy.js)
  }

  function say(text) {
    toast.textContent = text; toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.hidden = true), 4500);
  }

  window.addEventListener('resize', () => { if (open) resize(); });

  return {
    // The map data and names (from surroundings.js), whenever they are ready
    setData(nextFeatures, nextLabels) { features = nextFeatures; labels = nextLabels; loading.hidden = true; widths.clear(); redraw(); },
    // Fades in; resolves once it covers the whole screen
    show(seconds = 0.45) {
      root.hidden = false; open = true; chosen = null; busy = false; hover = null; tip.hidden = true; toast.hidden = true;
      root.style.transitionDuration = `${seconds}s`;
      resize(); fit();
      requestAnimationFrame(() => root.classList.add('on'));
      canvas.focus({ preventScroll: true });
      return opacityReached(root, 1);
    },
    // A deployment failed: the map is usable again, with a message
    release(message) { busy = false; chosen = null; redraw(); if (message) say(message); },
    // Fades away; resolves when gone
    hide(seconds = 0.45) {
      root.style.transitionDuration = `${seconds}s`;
      root.classList.remove('on');
      return opacityReached(root, 0).then(() => { root.hidden = true; open = false; });
    },
    // Online: everyone else exploring the campus, [{ n, x, z }] in world meters ([] while the connection is down:
    // status says why). null: offline, no dots and no legend entry
    setPlayers(list, status = 'online') {
      players = list ? list.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.z)) : null;
      playersKey.hidden = !players;
      playersNote.textContent = !players ? '' : status !== 'online' ? '(reconnecting…)' : players.length ? `(${players.length} exploring)` : '(none exploring yet)';
      redraw();
    },
    get players() { return players; },
    choose, // for automated checks: as a click at a world point
    say,
    get open() { return open; },
    get busy() { return busy; },
    get ready() { return !!features; },
    get toastText() { return toast.hidden ? '' : toast.textContent; },
    get view() { return { cx, cz, scale, width, height }; },
    toScreen, toWorld,
  };
}

const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function shortReason(spot) {
  if (spot.why === 'outside') return 'Choose a spot inside the gold outline';
  if (spot.why === 'water') return 'Water: choose dry ground';
  if (spot.why === 'building') return 'Inside a building: choose open ground';
  return 'No room to stand here';
}
