// The corner map: nearby buildings and the entrances one can use, paths, roads, lawns, and plazas, with the
// player's position and facing and a north mark. It has its own colors, so it
// reads the same by day and by night.
//
// Cost: the map round the player is drawn once into an image a good deal
// larger than the window that shows it. Each frame only slides that image and
// turns the arrow (two style changes, and none at all when nothing moved).
// The image is redrawn only when the player nears its edge.
//
// Built to grow: setZoom() takes named zoom levels (a wider one is ready for
// cycling), and setMarkers() places dots for other people or destinations.
const COLORS = { ground: '#2A313B', lawn: '#4B7A47', plaza: '#756F62', water: '#4E8FC4', road: '#8E939B', path: '#CFC7B2', building: '#B4553F', edge: '#6B2D20', door: '#FFFFFF', doorEdge: '#14161B' };
export const ZOOMS = { walk: 150, bike: 320 }; // meters across the small map
const SIZE = { small: 176, large: 344 }; // pixels; the large map shows twice as far at the same scale
const SPARE = 2.2; // the drawn image is this many times wider than the window
const CSS = `
  .minimap { position: relative; user-select: none; font: 600 11px system-ui, sans-serif; color: #fff; }
  .minimap .window { position: relative; overflow: hidden; border-radius: 12px; background: ${COLORS.ground};
    border: 1px solid rgba(255,255,255,.4); box-shadow: 0 2px 10px rgba(0,0,0,.45); }
  .minimap .turner { position: absolute; inset: 0; transform-origin: 50% 50%; }
  .minimap canvas { position: absolute; left: 0; top: 0; }
  .minimap .dot { position: absolute; width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 50%; border: 1.5px solid #14161B; }
  .minimap .you { position: absolute; left: 50%; top: 50%; width: 0; height: 0; }
  .minimap .you svg { position: absolute; left: -9px; top: -11px; filter: drop-shadow(0 0 2px rgba(0,0,0,.9)); }
  .minimap .north { position: absolute; left: 50%; top: 50%; width: 0; height: 0; pointer-events: none; }
  .minimap .north b { position: absolute; left: -9px; width: 18px; height: 18px; line-height: 18px; text-align: center; border-radius: 50%;
    background: rgba(16,18,24,.82); border: 1px solid rgba(255,255,255,.55); color: #FFCC00; font-size: 11px; }
  .minimap .buttons { position: absolute; right: 5px; top: 5px; display: flex; gap: 3px; }
  .minimap button { width: 19px; height: 19px; padding: 0; border-radius: 6px; border: 1px solid rgba(255,255,255,.4); background: rgba(16,18,24,.78);
    color: #fff; font: 600 12px/1 system-ui, sans-serif; cursor: pointer; }
  .minimap button:hover { background: rgba(60,64,74,.9); }
  .minimap button:focus-visible { outline: 2px solid #FFCC00; outline-offset: 1px; }
  .minimap .open { width: auto; height: auto; padding: 6px 12px; border-radius: 999px; font-size: 12px; }
`;

// features: from minimap-features.js
export function createMinimap(features, parent = null) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const root = document.createElement('div');
  root.className = 'minimap';
  root.innerHTML = `
    <div class="window">
      <div class="turner"><canvas></canvas><div class="dots"></div></div>
      <div class="you"><svg width="18" height="22" viewBox="0 0 18 22"><path d="M9 1 L16.5 20 L9 15.5 L1.5 20 Z" fill="#FFCC00" stroke="#14161B" stroke-width="1.6" stroke-linejoin="round"/></svg></div>
      <div class="north"><b>N</b></div>
      <div class="buttons">
        <button type="button" data-do="turn" title="North at the top, or the way you face at the top" aria-label="Turn the map with you">&#8635;</button>
        <button type="button" data-do="size" title="Larger or smaller map (N)" aria-label="Larger or smaller map">&#10530;</button>
        <button type="button" data-do="hide" title="Hide the map (M)" aria-label="Hide the map">&times;</button>
      </div>
    </div>
    <button type="button" class="open" data-do="hide" hidden>Map (M)</button>`;
  parent?.appendChild(root);
  const frame = root.querySelector('.window'), turner = root.querySelector('.turner'), canvas = root.querySelector('canvas'), dots = root.querySelector('.dots');
  const you = root.querySelector('.you'), north = root.querySelector('.north'), northMark = north.firstChild, opener = root.querySelector('.open');
  const ctx = canvas.getContext('2d');

  let large = false, hidden = false, headingUp = false, zoom = 'walk';
  let drawnAt = null; // { x, z }: the middle of the drawn image, or null when it must be redrawn
  let redraws = 0;
  let markers = [], last = { x: null, z: null, heading: null };
  const size = () => (large ? SIZE.large : SIZE.small);
  const across = () => ZOOMS[zoom] * (large ? SIZE.large / SIZE.small : 1); // meters across the window
  const scale = () => size() / across(); // pixels per meter

  function layout() {
    const px = size();
    frame.style.width = frame.style.height = `${px}px`;
    const density = Math.min(window.devicePixelRatio || 1, 2), image = Math.round(px * SPARE);
    canvas.width = canvas.height = Math.round(image * density);
    canvas.style.width = canvas.style.height = `${image}px`;
    northMark.style.top = `${-px / 2 + 5}px`;
    drawnAt = null; last.x = null;
  }

  // Draws everything within reach of (x, z) into the image
  function draw(x, z) {
    const s = (canvas.width / (size() * SPARE)) * scale(), half = canvas.width / 2, reach = (across() * SPARE) / 2;
    const seen = (f) => f.x1 > x - reach && f.x0 < x + reach && f.z1 > z - reach && f.z0 < z + reach;
    const trace = (part) => { for (let i = 0; i < part.length; i += 2) { const px = (part[i] - x) * s + half, pz = (part[i + 1] - z) * s + half; if (i) ctx.lineTo(px, pz); else ctx.moveTo(px, pz); } };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = COLORS.ground;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const fill = (list, color) => { ctx.fillStyle = color; ctx.beginPath(); for (const f of list) if (seen(f)) for (const part of f.parts) { trace(part); ctx.closePath(); } ctx.fill('evenodd'); };
    const stroke = (list, color, widen) => {
      ctx.strokeStyle = color; ctx.lineCap = ctx.lineJoin = 'round';
      const byWidth = new Map();
      for (const f of list) if (seen(f)) { if (!byWidth.has(f.width)) byWidth.set(f.width, []); byWidth.get(f.width).push(f); }
      for (const [width, group] of byWidth) { ctx.lineWidth = Math.max(1.2 * (canvas.width / (size() * SPARE)), width * s * widen); ctx.beginPath(); for (const f of group) trace(f.parts[0]); ctx.stroke(); }
    };
    fill(features.lawns, COLORS.lawn);
    fill(features.plazas, COLORS.plaza);
    fill(features.water, COLORS.water);
    stroke(features.roads, COLORS.road, 1);
    stroke(features.paths, COLORS.path, 0.55);
    fill(features.buildings, COLORS.building);
    ctx.strokeStyle = COLORS.edge; ctx.lineWidth = Math.max(1, canvas.width / (size() * SPARE));
    ctx.beginPath(); for (const f of features.buildings) if (seen(f)) for (const part of f.parts) { trace(part); ctx.closePath(); } ctx.stroke();
    // Entrances one can go in by: a tiny white door each, the same size at every zoom
    const u = canvas.width / (size() * SPARE);
    ctx.fillStyle = COLORS.door; ctx.strokeStyle = COLORS.doorEdge; ctx.lineWidth = u;
    ctx.beginPath(); for (const e of features.entrances ?? []) if (Math.abs(e.x - x) < reach && Math.abs(e.z - z) < reach) ctx.rect((e.x - x) * s + half - 1.75 * u, (e.z - z) * s + half - 2.5 * u, 3.5 * u, 5 * u);
    ctx.stroke(); ctx.fill();
    drawnAt = { x, z };
    redraws++;
    placeMarkers();
  }

  function placeMarkers() {
    if (!drawnAt) return;
    while (dots.children.length > markers.length) dots.lastChild.remove();
    while (dots.children.length < markers.length) dots.appendChild(Object.assign(document.createElement('div'), { className: 'dot' }));
    const image = size() * SPARE, s = scale();
    markers.forEach((m, i) => { const dot = dots.children[i]; dot.style.background = m.color ?? '#FFFFFF'; dot.style.left = `${(m.x - drawnAt.x) * s + image / 2}px`; dot.style.top = `${(m.z - drawnAt.z) * s + image / 2}px`; dot.title = m.label ?? ''; });
  }

  // Each frame. at: { x, z } the middle of the map; heading: walk-controls' angle (0 = north, turning counterclockwise)
  function update(at, heading) {
    if (hidden) return;
    if (last.x !== null && Math.abs(at.x - last.x) < 0.03 && Math.abs(at.z - last.z) < 0.03 && Math.abs(heading - last.heading) < 0.002) return;
    last = { x: at.x, z: at.z, heading };
    // Redraw before the window could show past the image's edge (with room for a turned map's corners)
    if (!drawnAt || Math.max(Math.abs(at.x - drawnAt.x), Math.abs(at.z - drawnAt.z)) > across() * 0.35) draw(at.x, at.z);
    const px = size(), image = px * SPARE, s = scale();
    const left = px / 2 - ((at.x - drawnAt.x) * s + image / 2), top = px / 2 - ((at.z - drawnAt.z) * s + image / 2);
    canvas.style.transform = dots.style.transform = `translate(${left.toFixed(2)}px, ${top.toFixed(2)}px)`;
    turner.style.transform = headingUp ? `rotate(${heading}rad)` : '';
    you.style.transform = headingUp ? '' : `rotate(${-heading}rad)`;
    north.style.transform = headingUp ? `rotate(${heading}rad)` : '';
    northMark.style.transform = headingUp ? `rotate(${-heading}rad)` : '';
  }

  const api = {
    update, element: root,
    setVisible(show) { root.hidden = !show; },
    get hidden() { return hidden; }, get large() { return large; }, get headingUp() { return headingUp; }, get zoom() { return zoom; },
    toggleHidden() { hidden = !hidden; frame.hidden = hidden; opener.hidden = !hidden; last.x = null; },
    toggleSize() { large = !large; layout(); },
    toggleHeadingUp() { headingUp = !headingUp; last.x = null; },
    // 'walk' or 'bike' (wider), for a later bicycle
    setZoom(name) { if (ZOOMS[name] && name !== zoom) { zoom = name; drawnAt = null; last.x = null; } },
    // Dots on the map: [{ x, z, color, label }] in scene meters (other players, a destination...)
    setMarkers(list) { markers = list; placeMarkers(); },
    // For checks: what the map shows right now
    get view() { return { meters: across(), pixels: size(), pixelsPerMeter: scale(), drawnAt, redraws }; },
  };
  root.addEventListener('click', (event) => {
    const action = event.target.closest('button')?.dataset.do;
    if (!action) return;
    event.target.closest('button').blur(); // so later key presses don't press it again
    if (action === 'hide') api.toggleHidden(); else if (action === 'size') api.toggleSize(); else api.toggleHeadingUp();
  });
  layout();
  return api;
}
