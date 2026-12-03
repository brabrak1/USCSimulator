// Places where the ground goes below the street, other than the Coliseum's
// bowl and the DMC's sunken garden (built with their landmarks).
//
// USC Village garage ramp: the drive down into the Village's underground
// garage, under the long open canopy beside Cowlings and Ilium. From the
// LiDAR (bare earth, 2023-24): 13 m wide, open to the street at its east end
// and falling about 3.1 m westward over 23 m to a level apron at the garage
// door. The panoramas (stop 307) show steel railings along its open sides and
// the canopy overhead (the canopy is drawn from its own record, canopies.js).
import { Builder, rectangle } from './kit.js';

const RAMP = {
  x0: 73.5, // the garage door wall (west)
  flat: 77.0, // the level apron runs from the door to here
  x1: 100.0, // the top of the ramp, at the street (east)
  z0: -551.5, z1: -538.5, // north and south edges
  floor: -3.1, // apron level below the street
  door: { z0: -549.0, z1: -541.0, height: 2.6 }, // the garage opening
};
const RAIL = 1.07; // railing height

function buildGarageRamp({ layers, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index); // scene axes
  const { x0, flat, x1, z0, z1, floor: f, door } = RAMP;
  // Floor: the level apron, then the slope up to the street
  b.quad('granite', [x0, f, z0], [flat, f, z0], [flat, f, z1], [x0, f, z1], [0, 1, 0]);
  b.quad('granite', [flat, f, z0], [x1, 0.01, z0], [x1, 0.01, z1], [flat, f, z1], [-f, x1 - flat, 0]);
  // Side walls, facing in (their foot follows the ramp)
  for (const [z, n] of [[z0, 1], [z1, -1]]) {
    b.quad('castStone', [x0, f, z], [flat, f, z], [flat, 0, z], [x0, 0, z], [0, 0, n]);
    b.tri('castStone', [flat, f, z], [x1, 0, z], [flat, 0, z], [0, 0, n]);
  }
  // The end wall with the garage door
  b.quad('castStone', [x0, f, z0], [x0, f, z1], [x0, 0, z1], [x0, 0, z0], [1, 0, 0]);
  b.quad('shadow', [x0 + 0.02, f, door.z0], [x0 + 0.02, f, door.z1], [x0 + 0.02, f + door.height, door.z1], [x0 + 0.02, f + door.height, door.z0], [1, 0, 0]);
  b.box('castStone', x0, x0 + 0.4, f + door.height, f + door.height + 0.5, door.z0 - 0.3, door.z1 + 0.3); // lintel
  // Railings along the north, south and west edges at street level
  const rail = (ax, az, bx, bz) => {
    const along = ax === bx ? 'z' : 'x';
    const [lo, hi] = along === 'x' ? [Math.min(ax, bx), Math.max(ax, bx)] : [Math.min(az, bz), Math.max(az, bz)];
    const at = along === 'x' ? az : ax;
    for (const [y0, y1] of [[RAIL - 0.06, RAIL], [0.5, 0.54]]) {
      if (along === 'x') b.box('steel', lo, hi, y0, y1, at - 0.03, at + 0.03);
      else b.box('steel', at - 0.03, at + 0.03, y0, y1, lo, hi);
    }
    for (let s = lo; s <= hi + 0.01; s += 2) {
      if (along === 'x') b.box('steel', s - 0.03, s + 0.03, 0, RAIL, at - 0.03, at + 0.03);
      else b.box('steel', at - 0.03, at + 0.03, 0, RAIL, s - 0.03, s + 0.03);
    }
  };
  rail(x0, z0, x1, z0);
  rail(x0, z1, x1, z1);
  rail(x0, z0, x0, z1);

  const thin = (ax0, ax1, az0, az1) => rectangle(ax0, ax1, az0, az1).map(([x, z]) => b.toScene(x, z));
  return {
    height: RAIL,
    // The railings block walking; the ramp is entered from the street at its east end
    collision: [thin(x0, x1, z0 - 0.15, z0 + 0.05), thin(x0, x1, z1 - 0.05, z1 + 0.15), thin(x0 - 0.15, x0 + 0.05, z0, z1)],
    collisionHeight: RAIL,
    cuts: [{ ring: thin(x0, x1, z0, z1), ramp: { from: b.toScene(flat, (z0 + z1) / 2), to: b.toScene(x1, (z0 + z1) / 2), y0: f, y1: 0 } }],
  };
}

export const SUNKEN_SITES = [
  { id: 'landmark/village-garage-ramp', name: 'USC Village garage ramp', build: buildGarageRamp },
];
