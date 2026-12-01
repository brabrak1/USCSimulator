// Decides, for every connection in the network, whether a character in the
// game can really use it. Mapped paths are not automatically walkable: the
// game has walls, fountains, furniture, solid stairs, and no bridges.
//   world: 'ok'          walked in both directions against the real collision
//          'blocked'     the walker could not get through (worldWhy says what stopped it)
//          'outside'     beyond the edge of the playable map
//          'unsupported' the map shows steps, a bridge, a tunnel, or another
//                        level that the game has no walkable surface for
// Nothing is repaired here. Disagreements between map and game are reported.
import { createWalkTester } from './walk-test.js';

export function validateNetwork(network, world) {
  const tester = createWalkTester(world);
  const report = { ok: 0, blocked: 0, unsupported: 0, outside: 0, okLength: 0, blockedList: [], unsupportedList: [], flatSteps: [] };
  const heightAt = (p) => world.surfaces?.heightAt(p[0], p[1]) ?? 0;

  for (const edge of network.edges) {
    const mark = (status, why, extra = {}) => {
      edge.world = status;
      if (why) edge.worldWhy = why;
      Object.assign(edge, extra);
      report[status]++;
      if (status === 'ok') report.okLength += edge.length;
      if (status === 'blocked') report.blockedList.push({ id: edge.id, name: edge.tags.name, why, at: extra.worldAt });
      if (status === 'unsupported') report.unsupportedList.push({ id: edge.id, kind: edge.kind, why });
    };

    if (edge.points.some(([x, z]) => beyond(world.bounds, x, z))) { mark('outside', 'outside the map'); continue; }
    // Other levels: the game is one ground plane plus a few listed surfaces
    if (edge.structure === 'bridge' || edge.structure === 'tunnel' || edge.level !== 0) {
      mark('unsupported', `${edge.structure ?? 'way'} on level ${edge.level}: the game has no surface at that height`);
      continue;
    }
    if (edge.kind === 'steps') {
      // Steps count only where the game has a walkable surface for them
      const modeled = edge.points.some((p) => heightAt(p) > 0.05);
      const walked = tester.bothWays(edge.points);
      if (!modeled) {
        const level = walked.forward.ok && walked.back.ok;
        if (level) report.flatSteps.push(edge.id);
        mark('unsupported', level ? 'steps on the map; the game has level ground here and no stair surface' : `steps on the map; in the game ${walked.forward.why ?? walked.back.why}`, { flatInGame: level });
        continue;
      }
      if (walked.forward.ok && walked.back.ok) mark('ok', null, { climbs: Math.abs((walked.forward.endY ?? 0) - (walked.forward.startY ?? 0)) });
      else mark('blocked', walked.forward.why ?? walked.back.why, { worldAt: walked.forward.at ?? walked.back.at });
      continue;
    }
    const walked = tester.bothWays(edge.points);
    if (walked.forward.ok && walked.back.ok) {
      const deviation = Math.max(walked.forward.maxDeviation, walked.back.maxDeviation);
      mark('ok', null, deviation > 0.5 ? { detour: deviation } : {});
    } else {
      const failed = walked.forward.ok ? walked.back : walked.forward;
      mark('blocked', failed.why, { worldAt: failed.at });
    }
  }
  report.okLength = Math.round(report.okLength);
  return report;
}

const beyond = (b, x, z) => !!b && (x < b.minX + 1 || x > b.maxX - 1 || z < b.minZ + 1 || z > b.maxZ - 1);

// May this profile use this connection?  profile: { allowRestricted }
export function usable(edge, profile = {}) {
  if (edge.world !== 'ok') return false;
  if (edge.foot === 'restricted' && !profile.allowRestricted) return false;
  return true;
}
