// DEVELOPMENT ONLY (?nav). Draws the walking network over the campus so it
// can be inspected: junctions, connections, doors, places, and one selected
// route. It adds its own lines and labels; it never moves or recolors
// anything belonging to the campus, and normal play never loads this file.
import * as THREE from 'three';

export const COLORS = {
  ok: '#2ECC71', approach: '#19D3F3', restricted: '#B07CFF', blocked: '#FF3B30', unsupported: '#FF9F0A', outside: '#8E8E93', island: '#FFD60A',
  verified: '#2ECC71', provisional: '#FFD60A', unresolved: '#FF3B30', excluded: '#8E8E93', place: '#4DA3FF', junction: '#FFFFFF', route: '#FF2D95',
};
const LIFT = 0.35; // meters above the ground, so lines sit over the paving

export function createOverlay(nav, heightAt = () => 0) {
  const group = new THREE.Group();
  group.name = 'navigation overlay (development)';
  const areaOf = new Map(nav.nodes.map((n) => [n.id, n.area]));
  const layers = {};
  const lines = (name, list, color, width = 1) => {
    const positions = [];
    for (const points of list) for (let i = 1; i < points.length; i++) positions.push(points[i - 1][0], heightAt(points[i - 1][0], points[i - 1][1]) + LIFT, points[i - 1][1], points[i][0], heightAt(points[i][0], points[i][1]) + LIFT, points[i][1]);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const object = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true, linewidth: width }));
    object.renderOrder = 900; object.frustumCulled = false; object.name = name;
    layers[name] = object; group.add(object);
  };
  const dots = (name, list, color, size) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(([x, z]) => [x, heightAt(x, z) + LIFT + 0.05, z]), 3));
    const object = new THREE.Points(geometry, new THREE.PointsMaterial({ color, size, sizeAttenuation: false, depthTest: false, transparent: true }));
    object.renderOrder = 901; object.frustumCulled = false; object.name = name;
    layers[name] = object; group.add(object);
  };

  // Connections, by what the game makes of them
  const status = (edge) => (edge.kind === 'approach' ? 'approach' : edge.world !== 'ok' ? edge.world : edge.foot === 'restricted' ? 'restricted' : areaOf.get(edge.a) > 0 ? 'island' : 'ok');
  const byStatus = {};
  for (const edge of nav.edges) (byStatus[status(edge)] ??= []).push(edge.points);
  for (const name of ['ok', 'approach', 'restricted', 'island', 'unsupported', 'blocked', 'outside']) lines(`connections: ${name}`, byStatus[name] ?? [], COLORS[name]);
  dots('junctions', nav.nodes.filter((n) => n.id[0] === 'j').map((n) => [n.x, n.z]), COLORS.junction, 3);

  // Doors, by how sure they are
  for (const name of ['verified', 'provisional', 'unresolved', 'excluded']) {
    dots(`doors: ${name}`, nav.accessPoints.filter((ap) => ap.status === name && ap.x !== undefined).map((ap) => ap.arrive ?? [ap.x, ap.z]), COLORS[name], name === 'verified' ? 7 : 6);
  }
  // Provisional approaches (walkable only across planting) are shown dashed-thin for inspection; routes never use them
  lines('approaches: provisional', nav.accessPoints.filter((ap) => ap.status === 'provisional' && ap.approach).map((ap) => ap.approach.points), COLORS.provisional);
  const nodeAt = new Map(nav.nodes.map((n) => [n.id, n]));
  dots('places', nav.places.flatMap((p) => p.arrivals.map((id) => [nodeAt.get(id).x, nodeAt.get(id).z])), COLORS.place, 9);

  // Names: buildings that have a category, and places
  const labels = new THREE.Group(); labels.name = 'labels'; layers.labels = labels; group.add(labels);
  const centerOf = (b) => { const own = nav.accessPoints.filter((ap) => ap.building === b.id && ap.x !== undefined); return own.length ? [own.reduce((s, ap) => s + ap.x, 0) / own.length, own.reduce((s, ap) => s + ap.z, 0) / own.length] : null; };
  for (const b of nav.buildings) {
    if (!b.categories.length) continue;
    const at = centerOf(b); if (!at) continue;
    labels.add(label(`${b.code ?? ''} · ${b.categories.map((c) => c.category).join(', ')}${b.doors.verified ? '' : ' · NO VERIFIED DOOR'}`, b.name ?? b.id, at[0], 26, at[1], b.doors.verified ? '#FFFFFF' : COLORS.unresolved));
  }
  for (const p of nav.places) if (p.x !== undefined) labels.add(label(`gathering${p.status === 'verified' ? '' : ' · UNRESOLVED'}`, p.name, p.x, 14, p.z, COLORS.place));

  // The selected route
  let routeLine = null;
  function showRoute(points) {
    if (routeLine) { group.remove(routeLine); routeLine.geometry.dispose(); routeLine.material.dispose(); routeLine = null; }
    if (!points) return;
    const curve = points.map(([x, z]) => new THREE.Vector3(x, heightAt(x, z) + LIFT + 0.25, z));
    const path = new THREE.CurvePath();
    for (let i = 1; i < curve.length; i++) if (curve[i].distanceTo(curve[i - 1]) > 1e-3) path.add(new THREE.LineCurve3(curve[i - 1], curve[i]));
    routeLine = new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(8, points.length * 4), 0.28, 5, false), new THREE.MeshBasicMaterial({ color: COLORS.route, depthTest: false, transparent: true, opacity: 0.9 }));
    routeLine.renderOrder = 950; routeLine.frustumCulled = false;
    group.add(routeLine);
  }
  return { group, layers, showRoute, setVisible(name, on) { if (layers[name]) layers[name].visible = on; } };
}

// Two lines of text that always face the camera
function label(top, bottom, x, y, z, color) {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 96;
  const c = canvas.getContext('2d');
  c.fillStyle = 'rgba(20, 20, 24, 0.72)'; c.fillRect(0, 0, 512, 96);
  c.textAlign = 'center'; c.fillStyle = color; c.font = '600 30px system-ui, sans-serif'; c.fillText(bottom.length > 34 ? `${bottom.slice(0, 33)}…` : bottom, 256, 38, 496);
  c.fillStyle = '#D0D0D8'; c.font = '24px system-ui, sans-serif'; c.fillText(top, 256, 76, 496);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false, transparent: true }));
  sprite.position.set(x, y, z); sprite.scale.set(42, 7.9, 1); sprite.renderOrder = 960;
  return sprite;
}
