// Keeps tree crowns out of buildings. A trunk can stand correctly beside a
// wall while its crown, drawn as a simple round shape, pushes through the
// wall or roof. For each tree this measures the gap from the trunk to the
// nearest wall that is tall enough to meet the crown, and if the crown is
// wider than that gap allows, narrows the crown (never the height, never the
// position). Trees are only left out when the trunk itself stands under a
// roof lower than the tree. Everything depends only on the tree's own record
// and the building outlines, so the result is the same on every load.
const CELL = 24; // grid cell size, meters
export const CLEARANCE = {
  overlap: 0.6, // a crown may brush this far into a wall, like real branches against a facade
  crownBase: 0.4, // crowns start at about this share of the tree's height
  minShare: 0.5, // a crown is never narrowed below this share of its width...
  minWidth: 1.6, // ...or below this many meters
};

function distanceToSegment(x, z, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
}

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

// obstacles: [{ id, height, rings }] - building outlines (courtyards are
// rings too, so a courtyard tree is measured against the courtyard's walls)
// roofs: [{ id, height, ring }] - covered areas such as arcade roofs
// Changes trees in place and returns a report of what was done.
export function clearTreesFromBuildings(trees, obstacles, roofs = [], options = CLEARANCE) {
  const grid = new Map();
  const add = (a, b, height, id) => {
    const segment = { a, b, height, id };
    for (let cx = Math.floor(Math.min(a.x, b.x) / CELL); cx <= Math.floor(Math.max(a.x, b.x) / CELL); cx++) {
      for (let cz = Math.floor(Math.min(a.z, b.z) / CELL); cz <= Math.floor(Math.max(a.z, b.z) / CELL); cz++) {
        const key = `${cx},${cz}`;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(segment);
      }
    }
  };
  for (const { id, height, rings } of obstacles) {
    for (const ring of rings) ring.forEach((p, i) => add(p, ring[(i + 1) % ring.length], height, id));
  }
  for (const { id, height, ring } of roofs) ring.forEach((p, i) => add(p, ring[(i + 1) % ring.length], height, id));

  const report = { narrowed: [], stillTouching: [], underRoof: [] };
  const kept = [];
  for (const tree of trees) {
    // A trunk standing under a roof lower than the tree would poke through it
    const cover = roofs.find((roof) => roof.height < tree.height && pointInRing(tree.x, tree.z, roof.ring));
    if (cover) {
      report.underRoof.push(`${tree.id}: ${tree.height.toFixed(1)} m tree under the ${cover.height.toFixed(1)} m roof of ${cover.id} (left out)`);
      continue;
    }
    kept.push(tree);
    const radius = tree.crownWidth / 2;
    const base = tree.height * options.crownBase;
    let gap = Infinity, nearest = null;
    const reach = radius + 1;
    for (let cx = Math.floor((tree.x - reach) / CELL); cx <= Math.floor((tree.x + reach) / CELL); cx++) {
      for (let cz = Math.floor((tree.z - reach) / CELL); cz <= Math.floor((tree.z + reach) / CELL); cz++) {
        for (const segment of grid.get(`${cx},${cz}`) ?? []) {
          if (segment.height <= base) continue; // the crown passes over low walls and pedestals
          const distance = distanceToSegment(tree.x, tree.z, segment.a, segment.b);
          if (distance < gap) { gap = distance; nearest = segment.id; }
        }
      }
    }
    const allowed = gap + options.overlap;
    if (radius <= allowed) continue;
    const width = Math.max(allowed * 2, tree.crownWidth * options.minShare, options.minWidth);
    if (width >= tree.crownWidth) continue;
    const note = `${tree.id}: crown ${tree.crownWidth.toFixed(1)} -> ${width.toFixed(1)} m, trunk ${gap.toFixed(1)} m from ${nearest}`;
    tree.crownWidthRecorded = tree.crownWidth;
    tree.crownWidth = Math.round(width * 100) / 100;
    (width / 2 > allowed + 0.05 ? report.stillTouching : report.narrowed).push(note);
  }
  return { trees: kept, report };
}
