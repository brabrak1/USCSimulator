// Interest management: which players each browser is told about, and how
// often. Everyone is on the same campus; this only decides how much of it
// each browser hears about.
//   * A grid of cells (settings.cell meters) finds who is near without
//     looking at every player.
//   * Each player in range is put in a band by distance: near (every
//     broadcast), mid, far (less often). A player is first sent within `far`
//     and dropped only beyond far + leaveMargin, so nobody flickers at the edge.
//   * A crowd is bounded by rank as well as distance: only the `fullCap`
//     nearest get the near band's rate, up to `midCap` the mid rate, the rest
//     the far rate, and at most `maxVisible` are sent at all. So 100 players
//     in one plaza cost each browser a fixed number of updates a second.
// No sockets, no timers: game.mjs calls this once a broadcast.

export function createGrid(cell) {
  const cells = new Map(); // cell key (a number: no string made for each look-up) -> Set of members
  const where = new Map(); // member -> key
  const cellKey = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);
  const keyOf = (x, z) => cellKey(Math.floor(x / cell), Math.floor(z / cell));
  return {
    // Put a member at (x, z), or move it there
    set(member, x, z) {
      const key = keyOf(x, z), old = where.get(member);
      if (old === key) return;
      if (old !== undefined) { const set = cells.get(old); set.delete(member); if (!set.size) cells.delete(old); }
      if (!cells.has(key)) cells.set(key, new Set());
      cells.get(key).add(member);
      where.set(member, key);
    },
    remove(member) {
      const old = where.get(member);
      if (old === undefined) return;
      const set = cells.get(old); set.delete(member); if (!set.size) cells.delete(old);
      where.delete(member);
    },
    // Calls fn(member) for every member in the cells within `radius` of (x, z) (some may be a little farther)
    near(x, z, radius, fn) {
      const x0 = Math.floor((x - radius) / cell), x1 = Math.floor((x + radius) / cell);
      const z0 = Math.floor((z - radius) / cell), z1 = Math.floor((z + radius) / cell);
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
        const set = cells.get(cellKey(cx, cz));
        if (set) for (const member of set) fn(member);
      }
    },
    get size() { return where.size; },
  };
}

// The players `viewer` should be told about now, each with a band (0 near, 1 mid, 2 far).
// viewer: { x, z }; others: [{ key, x, z }] (the viewer left out); known(key): true when the viewer is
// already being told about that player (they keep their place out to far + leaveMargin).
// -> Map key -> band, nearest first
export function chooseInterest(viewer, others, known, settings) {
  const { near, mid, far, leaveMargin, fullCap, midCap, maxVisible } = settings;
  const ranked = [];
  for (const other of others) {
    const d = Math.hypot(other.x - viewer.x, other.z - viewer.z);
    if (d <= far || (d <= far + leaveMargin && known(other.key))) ranked.push({ key: other.key, d });
  }
  ranked.sort((a, b) => a.d - b.d);
  const chosen = new Map();
  for (let i = 0; i < ranked.length && i < maxVisible; i++) {
    const { key, d } = ranked[i];
    let band = d <= near ? 0 : d <= mid ? 1 : 2;
    if (i >= fullCap && band === 0) band = 1; // a crowd: past the nearest few, less often
    if (i >= midCap) band = 2;
    chosen.set(key, band);
  }
  return chosen;
}

// Is a player in this band due an update in this broadcast? Spread over the broadcasts by player number,
// so the mid and far bands' updates do not all go out together.
export const due = (tick, key, band, every) => (tick + key) % every[band] === 0;
