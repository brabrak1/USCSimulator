// Is a player's reported movement believable? The browser moves its own
// player (so the controls stay instant) and reports where it got to; the
// server checks each report against what the game allows and refuses the
// ones it cannot believe. What is checked:
//   * every number is finite (protocol.js) and inside the map and a height range
//   * speed: an allowance of meters that refills at the mode's top speed, up
//     to `burst` seconds of it plus `slack` (a few reports bunched together by
//     the network are fine; a jump across the map is not), horizontally and
//     up and down separately
//   * the mode changes only in the game's own order (protocol.canTransition),
//     getting on the scooter only within reach of one's own scooter, and on Traveler only by his statue
//   * a scooter appears only near its owner (summoned), and otherwise moves
//     only as fast as a scooter can (rolling on after a jump), or with its rider
//   * except through a building's door or an elevator (src/interiors/doorways.js), however far apart its two sides are
// What is NOT checked (see README, Multiplayer): walls and buildings. The
// server never runs the walker's physics, so walking through a wall at a
// believable speed is not caught. No drawing, no sockets.
import { MODE, canTransition, isDroneMode } from '../src/net/protocol.js';
import { BOUNDS } from '../src/projection.js';
import { STATUE_SPOTS } from '../src/landmarks/statue-spots.js';
import { throughDoor } from '../src/interiors/doorways.js';

const MARGIN = 1; // meters outside the playable area still believed (the game keeps players inside it)

export function createMoveGuard(settings, bounds = BOUNDS) {
  const horizontal = (m) => (m === MODE.ride ? settings.ride : m === MODE.horse ? settings.horse : isDroneMode(m) ? settings.drone : settings.walk);
  const up = (m) => (isDroneMode(m) ? settings.droneVertical : settings.climb);
  const down = (m) => (m === MODE.droneDown ? settings.landingVertical : isDroneMode(m) ? settings.droneVertical : settings.fall);
  const inside = (s) => s.x >= bounds.minX - MARGIN && s.x <= bounds.maxX + MARGIN && s.z >= bounds.minZ - MARGIN && s.z <= bounds.maxZ + MARGIN && s.y >= settings.minY && s.y <= settings.maxY;

  // A guard's memory for one player: the last believed state and the allowances left
  function start(state, now) {
    return { x: state.x, y: state.y, z: state.z, m: state.m, t: now, h: cap(state.m, horizontal), u: cap(state.m, up), d: cap(state.m, down) };
  }
  const cap = (m, limit) => limit(m) * settings.burst + settings.slack;

  // memory: from start(); next: the reported state; scooter: the owner's scooter as last believed ({ x, y, z } or null).
  // -> null when believable (memory is moved on), else the reason
  function check(memory, next, scooter, now) {
    if (!inside(next)) return 'outside';
    if (next.m !== memory.m && !canTransition(memory.m, next.m)) return 'mode';
    if (next.m === MODE.ride && memory.m !== MODE.ride) {
      if (!scooter || Math.hypot(scooter.x - memory.x, scooter.z - memory.z) > settings.scooterReach) return 'mount';
    }
    const statue = STATUE_SPOTS.traveler;
    if (next.m === MODE.horse && memory.m !== MODE.horse && Math.hypot(statue.x - memory.x, statue.z - memory.z) > settings.statueReach) return 'mount';
    const elapsed = Math.max(0, now - memory.t);
    // Over a change of mode, the more generous of the two limits
    const hLimit = Math.max(horizontal(memory.m), horizontal(next.m));
    const uLimit = Math.max(up(memory.m), up(next.m)), dLimit = Math.max(down(memory.m), down(next.m));
    const h = Math.min(hLimit * settings.burst + settings.slack, memory.h + hLimit * elapsed);
    const u = Math.min(uLimit * settings.burst + settings.slack, memory.u + uLimit * elapsed);
    const d = Math.min(dLimit * settings.burst + settings.slack, memory.d + dLimit * elapsed);
    const far = Math.hypot(next.x - memory.x, next.z - memory.z), rise = next.y - memory.y;
    if (far > h || rise > u || -rise > d) {
      if (memory.m !== MODE.walk || next.m !== MODE.walk || !throughDoor(memory, next)) return 'speed';
      memory.h = h; memory.u = u; memory.d = d; // a door or an elevator: nothing was walked
    } else { memory.h = h - far; memory.u = u - Math.max(0, rise); memory.d = d - Math.max(0, -rise); }
    memory.x = next.x; memory.y = next.y; memory.z = next.z; memory.m = next.m; memory.t = now;
    return null;
  }

  // A scooter report. before: the scooter as last believed (or null); next: reported ({ x, y, z, h } or null);
  // owner: the owner's believed state (after this report); elapsed: seconds since the scooter last changed.
  // -> null when believable, else the reason
  function checkScooter(before, next, owner, elapsed) {
    if (!next) return owner.m === MODE.ride ? 'scooter' : null; // put away (never while riding it)
    if (!inside(next)) return 'outside';
    const nearOwner = Math.hypot(next.x - owner.x, next.z - owner.z) <= settings.summonReach && Math.abs(next.y - owner.y) <= 3;
    if (owner.m === MODE.ride) return Math.hypot(next.x - owner.x, next.z - owner.z) <= 1.5 ? null : 'scooter'; // under its rider
    if (nearOwner) return null; // summoned beside the owner, parked, or just got off
    if (!before) return 'scooter'; // a new scooter far from its owner
    // Rolling on by itself after its rider jumped off: no faster than a scooter goes
    const moved = Math.hypot(next.x - before.x, next.z - before.z);
    return moved <= settings.ride * Math.min(elapsed, settings.burst) + settings.slack ? null : 'scooter';
  }

  return { start, check, checkScooter, inside };
}
