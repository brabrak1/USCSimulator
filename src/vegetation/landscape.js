// Loads USC's landscape polygons (lawns and planting beds) once, for both
// the flat ground surfaces (ground.js) and the 3D plants (planting.js).
import { projectRing } from '../projection.js';
import { LANDSCAPE_COLORS } from '../config.js';

let cached = null;

// Returns { beds: [{ id, type, polygons: [[outer, ...holes], ...] }], report }.
// Never throws: if the file can't be used, beds is empty and report.error says why.
export function loadLandscape() {
  cached ??= (async () => {
    const report = { records: 0, byType: {}, skipped: { malformed: 0, 'unknown type': {} }, error: null };
    const beds = [];
    try {
      const response = await fetch('/data/usc-landscape.geojson');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!Array.isArray(data?.features)) throw new Error('not a GeoJSON feature list');
      report.records = data.features.length;

      for (const feature of data.features) {
        try {
          const type = String(feature?.properties?.type ?? '').trim();
          if (!(type in LANDSCAPE_COLORS)) {
            report.skipped['unknown type'][type || '(none)'] = (report.skipped['unknown type'][type || '(none)'] || 0) + 1;
            continue;
          }
          const geometry = feature.geometry;
          const raw = geometry?.type === 'Polygon' ? [geometry.coordinates] : geometry?.type === 'MultiPolygon' ? geometry.coordinates : null;
          if (!raw) throw new Error('not a polygon');
          const polygons = [];
          for (const rings of raw) {
            const outer = projectRing(rings[0]);
            if (!outer || outer.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.z))) continue;
            polygons.push([outer, ...rings.slice(1).map(projectRing).filter(Boolean)]); // holes are kept
          }
          if (!polygons.length) throw new Error('no usable outline');
          beds.push({ id: String(feature.id), type, polygons });
          report.byType[type] = (report.byType[type] || 0) + 1;
        } catch {
          report.skipped.malformed++;
        }
      }
    } catch (error) {
      report.error = error.message;
      console.error(`USC landscape data could not be loaded (${error.message}). The rest of the ground still works.`);
    }
    return { beds, report };
  })();
  return cached;
}
