// Reads the map tags on a path: may someone walk here, and is it on the
// ground? No drawing and no game state: the same answers for the same tags.

// May a pedestrian use this way?  -> { foot: 'yes' | 'restricted' | 'no', why }
// A specific "foot" tag outranks the general "access" tag (the map's own rule).
export function footAccess(tags, fromRoads = false) {
  const foot = tags.foot, access = tags.access;
  if (foot === 'yes' || foot === 'designated' || foot === 'permissive') return { foot: 'yes', why: `foot=${foot}` };
  if (foot === 'no') return { foot: 'no', why: 'foot=no' };
  if (foot === 'private' || foot === 'customers') return { foot: 'restricted', why: `foot=${foot}` };
  // A vehicle road is walked only when the map says pedestrians belong on it
  if (fromRoads) return { foot: 'no', why: 'vehicle road without a foot tag' };
  if (access === 'no') return { foot: 'no', why: 'access=no' };
  if (access === 'private' || access === 'customers') return { foot: 'restricted', why: `access=${access}` };
  return { foot: 'yes', why: `highway=${tags.highway}` };
}

// Where the way is in height: level 0 is the ground. Bridges, tunnels, and
// anything with a layer tag are kept apart from the ground.
export function elevation(tags) {
  const layer = Number.parseInt(tags.layer ?? '0', 10) || 0;
  const structure = tags.bridge && tags.bridge !== 'no' ? 'bridge'
    : tags.tunnel === 'building_passage' ? 'passage'
    : tags.tunnel && tags.tunnel !== 'no' ? 'tunnel'
    : null;
  return { level: layer, structure };
}

export function kindOf(tags) {
  if (tags.highway === 'steps') return 'steps';
  if (tags.footway === 'crossing') return 'crossing';
  if (tags.footway === 'sidewalk') return 'sidewalk';
  return 'walk';
}

// The tags worth keeping on each connection (for inspection and later use)
const KEEP = ['highway', 'name', 'footway', 'crossing', 'surface', 'lit', 'bicycle', 'foot', 'access', 'layer', 'bridge', 'tunnel', 'incline', 'step_count', 'handrail', 'ramp', 'width', 'covered', 'motor_vehicle', 'wheelchair'];
export const keptTags = (tags) => Object.fromEntries(KEEP.filter((key) => tags[key] !== undefined).map((key) => [key, tags[key]]));
