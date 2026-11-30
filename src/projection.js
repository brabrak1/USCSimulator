// Converts latitude/longitude to scene meters around the fixed ORIGIN.
// 1 unit = 1 meter. East is +x, north is -z.
import { ORIGIN, BBOX } from './config.js';

const METERS_PER_DEG_LAT = 110540;
const METERS_PER_DEG_LON = 111320 * Math.cos((ORIGIN.lat * Math.PI) / 180);

export function project(lon, lat) {
  return {
    x: (lon - ORIGIN.lon) * METERS_PER_DEG_LON,
    z: -(lat - ORIGIN.lat) * METERS_PER_DEG_LAT,
  };
}

// The bounding box edges in scene meters
const northWest = project(BBOX.west, BBOX.north);
const southEast = project(BBOX.east, BBOX.south);
export const BOUNDS = { minX: northWest.x, maxX: southEast.x, minZ: northWest.z, maxZ: southEast.z };
