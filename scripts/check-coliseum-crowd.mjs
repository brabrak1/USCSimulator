// Checks the Coliseum's crowd (src/coliseum-fans.js, src/coliseum-crowd-model.js) without a browser:
// everyone is drawn exactly once wherever the viewer is, the drawing stays inside its budget, and the
// video board's screen keeps clear of its housing. Run with: node scripts/check-coliseum-crowd.mjs [--report]
import { createColiseumCrowdModel } from '../src/coliseum-crowd-model.js';
import { S, N, point, fieldPoint } from '../src/landmarks/coliseum-geometry.js';
import { rowR, rowY } from '../src/landmarks/coliseum-access.js';
import { buildBoards } from '../src/landmarks/coliseum-parts.js';
import * as THREE from 'three';

let failed = 0, count = 0;
const check = (name, ok, detail = '') => { count++; if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); } };

const scene = new THREE.Scene(), model = createColiseumCrowdModel(scene, { addShadows() {} });
const meshes = model.group.children.filter((o) => o.isInstancedMesh), parts = meshes.filter((m) => /^Spectators, block/.test(m.name));
const stand = (k, row, up = 1.6) => { const [x, z] = point(k, (rowR(k, row) + rowR(k, row + 1)) / 2); return { x, y: rowY(k, row + 1) + up, z }; };
const [cx, cz] = fieldPoint(0, 0);
const places = { field: { x: cx, y: S.field + 1.7, z: cz }, lowRow: stand(52, 3), topRow: stand(60, 24), nearTunnel: stand(7, 9), air: { x: cx, y: 120, z: cz } };

check('the stands hold about 36,000 people and two squads of eleven', model.spectators > 34000 && model.spectators < 39000 && model.footballPlayers === 22, String(model.spectators));
const seats = parts.filter((m) => !/afar/.test(m.name)).reduce((n, m) => n + m.count, 0), at = new THREE.Vector3(), report = {};
let slowest = 0;
for (const [name, viewer] of Object.entries(places)) {
  for (let i = 0; i < 12; i++) model.update(i / 60, true, viewer); // the whole characters are made one outfit a frame
  const t = performance.now(); model.update(0.5, true, { ...viewer, x: viewer.x + 0.8 }); slowest = Math.max(slowest, performance.now() - t);
  model.update(0.6, true, viewer);
  const c = model.fans.counts(), shown = parts.filter((m) => m.visible);
  check(`${name}: every part of the stands is drawn in exactly one shape`, shown.length === parts.length / 2 && shown.reduce((n, m) => n + m.count, 0) === seats);
  // The far figures hide wherever a closer one is drawn: the same people, counted from where they sit
  const { uNear } = model.fans.uniforms; let hidden = 0;
  for (const m of parts.filter((p) => !/afar/.test(p.name))) for (let i = 0; i < m.count; i++) { at.fromArray(m.instanceMatrix.array, i * 16 + 12); if (Math.hypot(at.x - uNear.value.x, at.y - uNear.value.y, at.z - uNear.value.z) < uNear.value.w) hidden++; }
  check(`${name}: whoever is hidden as a far figure is drawn as a closer one, and nobody twice`, Math.abs(hidden - c.whole - c.close) <= 1, `${hidden} hidden, ${c.whole + c.close} drawn closer`);
  const triangles = Math.round(meshes.filter((m) => m.visible).reduce((n, m) => n + m.count * m.geometry.index.count / 3, 0));
  report[name] = { ...c, triangles };
  check(`${name}: the whole crowd stays under 5.5 million triangles, before anything out of view is left out`, triangles < 5.5e6, String(triangles));
}
check('whole characters are drawn beside a viewer in the stands, and none from the field', report.lowRow.whole >= 30 && report.field.whole === 0, JSON.stringify(report.lowRow));
check('working out who is near takes a few milliseconds at most', slowest < 25, `${slowest.toFixed(1)} ms`);
check('a crowd out of range is not drawn', (model.update(1, false, places.field), model.group.visible === false));

// The west video board: no face of the housing within half a meter behind the screen
const quads = [], record = { quad: (layer, ...p) => quads.push({ layer, p }), box: (layer, x0, x1, y0, y1, z0, z1, { skip = '' } = {}) => { if (!skip.includes('right')) quads.push({ layer, box: [x1, y0, y1, z0, z1] }); } };
buildBoards(record);
const screen = quads.find((q) => q.layer === 'black').p, sx = screen[0][0];
const behind = quads.filter((q) => q.box && q.box[1] < 30 && q.box[2] > 32 && q.box[3] < 720 && q.box[4] > 725).map((q) => sx - q.box[0]);
check('the video board\'s screen stands at least half a meter clear of its housing', behind.length > 0 && behind.every((d) => d >= 0.5), behind.join());

console.log(failed ? `${failed} of ${count} Coliseum crowd checks FAILED` : `${count} Coliseum crowd checks passed.`);
if (process.argv.includes('--report')) console.log(report, `sorting ${slowest.toFixed(1)} ms`);
process.exit(failed ? 1 : 0);
