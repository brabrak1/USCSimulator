// DEVELOPMENT ONLY. Loaded when the page address has ?collision, and never
// otherwise: draws what blocks and what holds up a walker around the player
// (or the map camera), so collision can be compared with the drawn campus.
//   solids: every collision prism as a wire box from its bottom to its top,
//     colored by how it acts on a person standing beside it (see LEGEND)
//   surfaces: walkable levels (flat, ramps, decks open underneath, sunken places)
//   ceilings: covered walks and roofs over walkable ground
//   passages: the crossings each landmark names (open, rail, blocked), the
//     same ones scripts/check-collision.mjs walks
//   entrances: the Coliseum's walking routes, street to seating bowl
// A panel lists the solids nearest the player with their height ranges.
// From the console: __collision.refresh(), __collision.near
import * as THREE from 'three';
import { PLAYER } from '../config.js';
import { entranceRoutes } from '../landmarks/coliseum-access.js';

const RADIUS = 40; // meters around the focus point that are drawn
const LEGEND = {
  full: ['#FF3B30', 'full height (never passed)'],
  tall: ['#FF9F0A', `too tall to jump (over ${PLAYER.jumpHeight} m)`],
  jump: ['#30D158', `jumpable (${PLAYER.stepUp}–${PLAYER.jumpHeight} m)`],
  step: ['#8E8E93', `stepped onto (under ${PLAYER.stepUp} m)`],
  over: ['#0A84FF', 'overhead (walk under)'],
  surface: ['#64D2FF', 'walkable surface'],
  deck: ['#BF5AF2', 'deck (open underneath)'],
  ceiling: ['#FFD60A', 'ceiling'],
  open: ['#30D158', 'passage: open'],
  blocked: ['#FF3B30', 'passage: must stay blocked'],
  rail: ['#FF9F0A', 'passage: rail across'],
  route: ['#FF2D95', 'Coliseum entrance route'],
};

export function startCollisionDev(app) {
  const group = new THREE.Group();
  group.name = 'collision overlay (development)';
  app.scene.add(group);
  const show = Object.fromEntries(['solids', 'surfaces', 'ceilings', 'passages', 'entrances'].map((k) => [k, true]));
  const panel = buildPanel(show, () => refresh(true));
  let last = null, timer = 0, routes = null;
  const api = { near: [], refresh: () => refresh(true), group };
  window.__collision = api;

  function focus() {
    const p = app.mode === 'walk' ? app.walkControls.position : app.mapControls.target ?? app.camera.position;
    return { x: p.x, y: p.y ?? 0, z: p.z };
  }

  function refresh(force = false) {
    const campus = app.campus;
    if (!campus) return;
    const f = focus();
    if (!force && last && Math.hypot(f.x - last.x, f.z - last.z) < 6) { listNear(campus, f); return; }
    last = f;
    for (const child of [...group.children]) { child.geometry.dispose(); child.material.dispose(); group.remove(child); }
    const buckets = {}; // color -> positions
    const seg = (key, a, b) => { (buckets[key] ??= []).push(a.x, a.y, a.z, b.x, b.y, b.z); };
    const inReach = (box) => box[2] > f.x - RADIUS && box[0] < f.x + RADIUS && box[3] > f.z - RADIUS && box[1] < f.z + RADIUS;
    const { collision, surfaces } = campus;

    if (show.solids) {
      for (const solid of collision.solidsIn(f.x - RADIUS, f.z - RADIUS, f.x + RADIUS, f.z + RADIUS)) {
        if (!inReach(solid.box)) continue;
        for (const ring of solid.rings) {
          const cx = ring.reduce((s, p) => s + p.x, 0) / ring.length, cz = ring.reduce((s, p) => s + p.z, 0) / ring.length;
          const top0 = Number.isFinite(solid.y1) ? solid.y1 : null;
          // The level a person beside it stands on: the highest walkable level under its top
          const stand = Math.max(surfaces.heightAt(cx, cz, (top0 ?? 1e6) - 0.02), Number.isFinite(solid.y0) ? -Infinity : Math.min(0, surfaces.heightAt(cx, cz)));
          const ground = Number.isFinite(stand) ? stand : 0;
          const bottom = Number.isFinite(solid.y0) ? solid.y0 : ground;
          const top = top0 ?? bottom + 40;
          const rel = top - ground;
          const kind = Number.isFinite(solid.y0) && solid.y0 > ground + 0.3 ? 'over' : rel <= PLAYER.stepUp + 0.01 ? 'step' : rel <= PLAYER.jumpHeight + 0.01 ? 'jump' : rel <= PLAYER.height + PLAYER.jumpHeight ? 'tall' : 'full';
          for (let i = 0; i < ring.length; i++) {
            const a = ring[i], b = ring[(i + 1) % ring.length];
            seg(kind, { x: a.x, y: top, z: a.z }, { x: b.x, y: top, z: b.z });
            seg(kind, { x: a.x, y: bottom, z: a.z }, { x: b.x, y: bottom, z: b.z });
            if (ring.length <= 8 || i % Math.ceil(ring.length / 8) === 0) seg(kind, { x: a.x, y: bottom, z: a.z }, { x: a.x, y: top, z: a.z });
          }
        }
      }
    }
    const ringLines = (key, ring, yAt) => { for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; seg(key, { x: a.x, y: yAt(a) + 0.04, z: a.z }, { x: b.x, y: yAt(b) + 0.04, z: b.z }); } };
    const boxOf = (ring) => [Math.min(...ring.map((p) => p.x)), Math.min(...ring.map((p) => p.z)), Math.max(...ring.map((p) => p.x)), Math.max(...ring.map((p) => p.z))];
    if (show.surfaces) {
      for (const s of surfaces.surfaces) {
        if (!s.ring || !Number.isFinite(s.top) || !inReach(boxOf(s.ring))) continue;
        ringLines(s.deck ? 'deck' : 'surface', s.ring, (p) => (s.ramp ? surfaces.heightAt(p.x, p.z, s.top + 0.01) : s.top));
      }
    }
    if (show.ceilings) for (const c of surfaces.ceilings) if (c.ring && inReach(boxOf(c.ring))) ringLines('ceiling', c.ring, () => c.height - 0.04);
    if (show.passages) {
      for (const o of campus.buildingOutlines) {
        for (const p of o.passages ?? []) {
          if (Math.hypot(p.a.x - f.x, p.a.z - f.z) > RADIUS) continue;
          seg(p.kind, { x: p.a.x, y: p.y + 0.15, z: p.a.z }, { x: p.b.x, y: p.y + 0.15, z: p.b.z });
        }
      }
    }
    if (show.entrances) {
      routes ??= entranceRoutes();
      for (const r of routes) {
        const pts = [r.street, r.portal, r.deepest, r.inside].map((p) => ({ x: p.x, y: (p.y ?? surfaces.heightAt(p.x, p.z, (p.y ?? 0) + 0.5)) + 0.2, z: p.z }));
        if (pts.every((p) => Math.hypot(p.x - f.x, p.z - f.z) > RADIUS * 3)) continue;
        for (let i = 1; i < pts.length; i++) seg('route', pts[i - 1], pts[i]);
      }
    }
    for (const [key, positions] of Object.entries(buckets)) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      const lines = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: LEGEND[key][0], depthTest: key === 'surface', transparent: true, opacity: key === 'surface' ? 0.8 : 1 }));
      lines.renderOrder = 950; lines.frustumCulled = false; lines.name = key;
      group.add(lines);
    }
    listNear(campus, f);
  }

  // The solids nearest the focus point, with their height ranges
  function listNear(campus, f) {
    const near = [];
    for (const solid of campus.collision.solidsIn(f.x - 4, f.z - 4, f.x + 4, f.z + 4)) {
      let best = Infinity;
      for (const ring of solid.rings) for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length], dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz;
        const t = l ? Math.max(0, Math.min(1, ((f.x - a.x) * dx + (f.z - a.z) * dz) / l)) : 0;
        best = Math.min(best, Math.hypot(f.x - a.x - t * dx, f.z - a.z - t * dz));
      }
      if (best < 4) near.push({ id: solid.id, y0: solid.y0, y1: solid.y1, distance: best });
    }
    near.sort((a, b) => a.distance - b.distance);
    api.near = near.slice(0, 8);
    const h = (v) => (Number.isFinite(v) ? v.toFixed(2) : v > 0 ? '∞' : '−∞');
    panel.near(`feet ${f.y.toFixed(2)} · ground ${h(campus.surfaces.heightAt(f.x, f.z, f.y + 0.05))} · overhead ${h(campus.surfaces.ceilingAbove(f.x, f.z, f.y + PLAYER.height - 0.01))}\n` +
      api.near.map((s) => `${s.distance.toFixed(1)} m  ${s.id}  ${h(s.y0)} → ${h(s.y1)}`).join('\n'));
  }

  return {
    update(dt) {
      timer -= dt;
      if (timer > 0) return;
      timer = 0.4;
      refresh();
    },
  };
}

function buildPanel(show, onChange) {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:50;background:rgba(20,20,24,.86);color:#eee;font:12px/1.4 ui-monospace,monospace;padding:10px 12px;border-radius:8px;max-width:360px;pointer-events:auto';
  const title = document.createElement('div');
  title.textContent = 'Collision (development)';
  title.style.cssText = 'font-weight:bold;margin-bottom:4px';
  box.append(title);
  for (const key of Object.keys(show)) {
    const label = document.createElement('label');
    label.style.cssText = 'margin-right:8px;white-space:nowrap';
    const input = document.createElement('input');
    input.type = 'checkbox'; input.checked = true;
    input.addEventListener('change', () => { show[key] = input.checked; onChange(); input.blur(); });
    label.append(input, ` ${key}`);
    box.append(label);
  }
  const legend = document.createElement('div');
  legend.style.cssText = 'margin:6px 0;display:grid;grid-template-columns:1fr 1fr;gap:0 8px';
  for (const [color, text] of Object.values(LEGEND)) {
    const row = document.createElement('div');
    row.innerHTML = `<span style="display:inline-block;width:10px;height:3px;background:${color};vertical-align:middle;margin-right:4px"></span>`;
    row.append(text);
    legend.append(row);
  }
  box.append(legend);
  const near = document.createElement('pre');
  near.style.cssText = 'margin:0;white-space:pre-wrap;color:#ccc';
  box.append(near);
  document.body.append(box);
  return { near: (text) => { near.textContent = text; } };
}
