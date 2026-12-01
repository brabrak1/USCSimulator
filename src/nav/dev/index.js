// DEVELOPMENT ONLY. Loaded when the page address has ?nav, and never
// otherwise: the navigation overlay, a small panel for asking for routes,
// and one optional test character. See SPEC.md (Phase 16).
// From the browser console: __nav.route('usc/BSR', 'usc/THH'), __nav.walk(...)
import { loadNavigation } from '../navigation.js';
import { createOverlay, COLORS } from './overlay.js';
import { createTestWalker } from './test-walker.js';
import { BOUNDS } from '../../projection.js';

export function startNavDev(app) {
  let ready = false, overlay = null, walker = null, service = null;
  const panel = buildPanel();
  loadNavigation().then((loaded) => { service = loaded; }).catch((error) => { panel.say(error.message); });

  function begin() {
    const campus = app.campus;
    overlay = createOverlay(service.data, (x, z) => campus.surfaces?.heightAt(x, z) ?? 0);
    app.scene.add(overlay.group);
    walker = createTestWalker(app.scene, { collision: campus.collision, surfaces: campus.surfaces, bounds: BOUNDS });
    panel.fill(service, overlay);
    panel.onRoute = (from, to) => show(from, to);
    panel.onWalk = (fast) => api.walkShown({ fast });
    ready = true;
    const r = service.data.report;
    panel.say(`${(r.usable.meters / 1000).toFixed(1)} km usable of ${(r.generated.meters / 1000).toFixed(1)} km mapped · ${r.doors.verified} verified doors of ${r.doors.surveyed} · ${r.buildings.withVerifiedDoor} buildings reachable`);
  }

  let shown = null;
  function show(from, to) {
    const result = service.route(from, to);
    shown = result.ok ? result : null;
    overlay.showRoute(result.ok ? result.points : null);
    panel.say(result.ok
      ? `${result.from.name} → ${result.to.name}: ${result.distance} m, about ${Math.round(result.distance / 3 / 6) / 10} min on foot. Ends at ${result.arrival.at}${result.arrival.at === 'door' ? ` ${result.arrival.door} (interior ${result.arrival.interior})` : ''}.`
      : `No route (${result.reason}): ${result.detail}`);
    return result;
  }

  const api = {
    get service() { return service; },
    get ready() { return ready; },
    route: (from, to) => service.route(from, to),
    show,
    // Sends the test character along a route; resolves when it arrives or gets stuck
    async walk(from, to, options) { const r = show(from, to); if (!r.ok) return r; return api.walkShown(options); },
    async walkShown(options) {
      if (!shown) return { arrived: false, why: 'no route is shown' };
      const outcome = await walker.follow(shown.points, options);
      panel.say(outcome.arrived ? `Test character arrived: ${outcome.meters} m walked, at most ${outcome.offLine} m off the line.` : `Test character did NOT arrive: ${outcome.why} after ${outcome.meters} m.`);
      return { ...outcome, expected: shown.distance, endY: walker.state.y };
    },
    get walker() { return walker; },
    get overlay() { return overlay; },
  };
  window.__nav = api;

  return {
    update(dt) {
      if (!ready) { if (service && app.campus) begin(); return; }
      walker.update(dt);
    },
  };
}

// The panel: plain HTML in a corner. It exists only under ?nav.
function buildPanel() {
  const box = document.createElement('div');
  box.id = 'nav-dev';
  box.style.cssText = 'position:fixed;top:10px;left:10px;z-index:50;width:330px;max-height:88vh;overflow:auto;padding:10px 12px;background:rgba(18,18,22,.9);color:#eee;font:12px/1.45 system-ui,sans-serif;border-radius:8px;border:1px solid #444';
  box.innerHTML = '<b style="color:#FFCC00">Navigation (development)</b><div data-say style="margin:6px 0;color:#ccc">Loading navigation data…</div>';
  document.body.appendChild(box);
  const sayBox = box.querySelector('[data-say]');
  const api = {
    say: (text) => { sayBox.textContent = text; },
    onRoute: () => {}, onWalk: () => {},
    fill(service, overlay) {
      const options = (verifiedOnly) => {
        const groups = [];
        for (const category of ['residential', 'academic', 'library', 'dining']) {
          const list = service.byCategory(category).filter((b) => !verifiedOnly || b.doors.verified > 0);
          groups.push(`<optgroup label="${category}">${list.map((b) => `<option value="${b.id}">${b.code ?? ''} ${escape(b.name ?? b.id)}${b.doors.verified ? '' : ' (no verified door)'}</option>`).join('')}</optgroup>`);
        }
        groups.push(`<optgroup label="outdoor gathering">${service.places.map((p) => `<option value="${p.id}">${escape(p.name)}${p.status === 'verified' ? '' : ' (unresolved)'}</option>`).join('')}</optgroup>`);
        return groups.join('');
      };
      const select = (label, initial) => { const el = document.createElement('select'); el.style.cssText = 'width:100%;margin:2px 0 6px'; el.innerHTML = options(false); el.value = initial; const wrap = document.createElement('label'); wrap.textContent = label; wrap.appendChild(el); box.appendChild(wrap); return el; };
      const from = select('From', 'usc/BSR'), to = select('To', 'usc/THH');
      const button = (text, fn) => { const el = document.createElement('button'); el.textContent = text; el.style.cssText = 'margin:2px 6px 6px 0;padding:3px 8px'; el.onclick = fn; box.appendChild(el); return el; };
      button('Show route', () => api.onRoute(from.value, to.value));
      button('Walk it', () => api.onWalk(false));
      button('Run it', () => api.onWalk(true));
      button('Swap', () => { [from.value, to.value] = [to.value, from.value]; api.onRoute(from.value, to.value); });
      const legend = document.createElement('div'); legend.style.marginTop = '4px';
      const names = { 'connections: ok': ['usable', COLORS.ok], 'connections: approach': ['door approach (walked)', COLORS.approach], 'connections: island': ['usable but cut off from the main area', COLORS.island], 'connections: restricted': ['restricted access', COLORS.restricted], 'connections: unsupported': ['unsupported: steps, bridges, levels', COLORS.unsupported], 'connections: blocked': ['blocked in the game', COLORS.blocked], 'connections: outside': ['outside the map', COLORS.outside], junctions: ['junctions', COLORS.junction], 'doors: verified': ['doors: verified', COLORS.verified], 'doors: provisional': ['doors: provisional', COLORS.provisional], 'approaches: provisional': ['provisional approaches (not routed)', COLORS.provisional], 'doors: unresolved': ['doors: unresolved', COLORS.unresolved], 'doors: excluded': ['doors: not for arrival', COLORS.excluded], places: ['gathering place arrivals', COLORS.place], labels: ['names and categories', '#FFFFFF'] };
      for (const [layer, [text, color]] of Object.entries(names)) {
        const row = document.createElement('label'); row.style.cssText = 'display:block;cursor:pointer';
        const tick = document.createElement('input'); tick.type = 'checkbox'; tick.checked = !['doors: excluded', 'connections: outside'].includes(layer);
        overlay.setVisible(layer, tick.checked);
        tick.onchange = () => overlay.setVisible(layer, tick.checked);
        row.append(tick, Object.assign(document.createElement('span'), { textContent: ' ■ ', style: `color:${color}` }), text);
        legend.appendChild(row);
      }
      box.appendChild(legend);
    },
  };
  return api;
}
const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
