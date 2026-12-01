// Draws buildings whose roof levels were measured from the LiDAR survey.
// Each measured roof region becomes its own block: walls from the ground up
// to that region's height, with a flat roof or (where the survey shows an
// even tilt) a sloped tile roof. Taller regions simply stand above lower ones.
import * as THREE from 'three';
import { addWalls } from './walls.js';
import { addFlatRoof } from './roofs.js';
import { PALETTE } from './landmarks/palette.js';

// The survey file, keyed by building record id. null if it is missing or
// unreadable, in which case every building is drawn the ordinary way.
export async function loadSurvey() {
  try {
    const response = await fetch('/data/survey-buildings.json');
    if (!response.ok) return null;
    return (await response.json()).buildings ?? null;
  } catch {
    return null;
  }
}

// [x0, z0, x1, z1, ...] -> [{ x, z }, ...]
function toRing(flat) {
  const ring = [];
  for (let i = 0; i < flat.length; i += 2) ring.push({ x: flat[i], z: flat[i + 1] });
  return ring;
}

function ringArea(ring) {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) sum += ring[j].x * ring[i].z - ring[i].x * ring[j].z;
  return sum / 2;
}

// Walls for one ring of a roof region. Edges that face open air get the full
// treatment (stone base, windows, stone top band) up to `wallTop`. Edges where
// another roof region of the same building is on the far side only show above
// that neighbor, so they are one plain surface starting at `low` (just under
// the building's lowest roof). heightAt gives the roof height at a point.
function addRegionWalls(layers, ring, isHole, openAir, wallTop, heightAt, low, plain, index) {
  // Under a flat roof every wall has the same top. Under a tilted roof each
  // wall gets windows up to its own lower end (wallTop = null).
  const edgeTop = (i) => wallTop ?? Math.min(heightAt(ring[i]), heightAt(ring[(i + 1) % ring.length]));
  if (wallTop !== null) {
    addWalls(layers, ring, isHole, wallTop, plain, index, 0, openAir);
  } else {
    for (let i = 0; i < ring.length; i++) {
      if (openAir[i] === '0') continue;
      const only = '0'.repeat(i) + '1' + '0'.repeat(ring.length - i - 1);
      addWalls(layers, ring, isHole, Math.max(1, edgeTop(i)), plain, index, 0, only);
    }
  }
  const surface = plain ? layers.concrete : layers.brick;
  const outward = (ringArea(ring) > 0 ? 1 : -1) * (isHole ? -1 : 1);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length < 0.01) continue;
    const ha = heightAt(a), hb = heightAt(b);
    // Open-air edges are already built up to wallTop; hidden-base edges start at `low`
    const from = openAir[i] === '0' ? Math.min(low, ha, hb) : Math.max(1, edgeTop(i));
    if (Math.max(ha, hb) - from < 0.05) continue;
    const nx = ((b.z - a.z) / length) * outward, nz = (-(b.x - a.x) / length) * outward;
    surface.quad([a.x, from, a.z, 0, from], [b.x, from, b.z, length, from], [b.x, hb, b.z, length, hb], [a.x, ha, a.z, 0, ha], nx, 0, nz, index);
  }
}

// measured: one building's entry in the survey file (see survey/export_runtime.py)
// plain: concrete walls without windows (stadiums, parking structures)
export function addSurveyBuilding(layers, measured, index, plain) {
  for (const part of measured.parts) {
    part.r.forEach((flatRings, n) => {
      const [outer, ...holes] = flatRings.map(toRing);
      if (outer.length < 3) return;
      const rings = [outer, ...holes];
      if (!part.p) {
        // Flat roof at one measured height
        rings.forEach((ring, i) => addRegionWalls(layers, ring, i > 0, part.e[n][i], part.h, () => part.h, measured.low, plain, index));
        if (plain) {
          addFlatRoof(layers.concrete, outer, holes, part.h, index);
        } else {
          layers.detail.color = PALETTE.gravel; // pale flat roof
          addFlatRoof(layers.detail, outer, holes, part.h, index);
        }
        return;
      }
      // Tilted roof: height = c + a*x + b*z, kept within the measured range
      const [a, b, c] = part.p;
      const heightAt = (p) => THREE.MathUtils.clamp(c + a * p.x + b * p.z, part.lo - 0.5, part.hi + 0.5);
      rings.forEach((ring, i) => addRegionWalls(layers, ring, i > 0, part.e[n][i], null, heightAt, measured.low, plain, index));
      const points = rings.flat();
      const toVectors = (ring) => ring.map((p) => new THREE.Vector2(p.x, p.z));
      const roof = plain ? layers.concrete : layers.roof;
      for (const face of THREE.ShapeUtils.triangulateShape(toVectors(outer), holes.map(toVectors))) {
        const [p, q, r] = face.map((k) => [points[k].x, heightAt(points[k]), points[k].z, points[k].x, points[k].z]);
        roof.triangle(p, q, r, -a, 1, -b, index);
      }
    });
  }
}
