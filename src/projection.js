// Converts latitude/longitude to scene meters around the fixed ORIGIN.
// 1 unit = 1 meter. East is +x, north is -z.
import { ORIGIN } from './config.js';

const METERS_PER_DEG_LAT = 110540;
const METERS_PER_DEG_LON = 111320 * Math.cos((ORIGIN.lat * Math.PI) / 180);

export function project(lon, lat) {
  return {
    x: (lon - ORIGIN.lon) * METERS_PER_DEG_LON,
    z: -(lat - ORIGIN.lat) * METERS_PER_DEG_LAT,
  };
}
