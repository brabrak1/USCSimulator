// Tommy Trojan guard duty: the rules. Five nights of rivalry week; things
// rustle in the bushes, eyes look out, and only some of them are Bruins with
// blue paint. No drawing, sound or page code (guard.js, guard-art.js); places
// are pixels of the game's own small screen.
export const SCREEN = { w: 256, h: 192 };
export const STATUE = { x: 128, y: 138 }; // the pedestal's foot, where the paint is thrown from
export const PAINT = 5; // splats that ruin him
export const COMPLAINTS = 5; // innocent parties flashed before you are relieved of duty
// Where somebody can hide: the middle of the bush at its foot
export const SPOTS = [
  { x: 30, y: 116 }, { x: 74, y: 102 }, { x: 184, y: 102 }, { x: 228, y: 116 },
  { x: 40, y: 160 }, { x: 88, y: 178 }, { x: 170, y: 178 }, { x: 216, y: 160 },
];
// visitors: how many come; every: seconds between them; hide, peek, dash: seconds spent rustling, looking out, running; decoys: the share who mean no harm
export const NIGHTS = [
  { day: 'MONDAY', line: 'A QUIET NIGHT. PROBABLY.', visitors: 7, every: 2.2, hide: 2.4, peek: 2.1, dash: 2.4, decoys: 0.3 },
  { day: 'TUESDAY', line: 'SOMEBODY BOUGHT BLUE PAINT', visitors: 9, every: 1.9, hide: 2.1, peek: 1.8, dash: 2.1, decoys: 0.34 },
  { day: 'WEDNESDAY', line: 'THE SQUIRRELS ARE RESTLESS', visitors: 12, every: 1.6, hide: 1.9, peek: 1.5, dash: 1.8, decoys: 0.42 },
  { day: 'THURSDAY', line: 'A BUS ARRIVED FROM WESTWOOD', visitors: 14, every: 1.3, hide: 1.7, peek: 1.3, dash: 1.6, decoys: 0.36 },
  { day: 'FRIDAY', line: 'THEY ARE ALL HERE', visitors: 18, every: 1.05, hide: 1.5, peek: 1.15, dash: 1.4, decoys: 0.34 },
];
export const DECOYS = ['squirrel', 'student', 'dog'];
export const POINTS = { hide: 300, peek: 200, dash: 100, wrong: -150, clean: 500 }; // the earlier the braver
const REACH = { hide: 15, peek: 16, dash: 15 }, INTRO = 2.6, CLEAR = 2.6, COOL = 0.35;

export function createGuard({ random = Math.random } = {}) {
  let night = 0, phase = 'intro', t = 0, paint = 0, complaints = 0, score = 0, cool = 0, toCome = [], next = 0, why = null, nightPaint = 0;
  const visitors = [], counts = { caught: 0, early: 0, wrong: 0, missed: 0 };
  let events = [];
  const tell = (type, more = {}) => events.push({ type, ...more });

  function startNight() {
    const plan = NIGHTS[night], decoys = Math.round(plan.visitors * plan.decoys);
    toCome = Array.from({ length: plan.visitors }, (_, i) => (i < decoys ? DECOYS[Math.floor(random() * DECOYS.length)] : 'bruin'));
    for (let i = toCome.length - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)); [toCome[i], toCome[k]] = [toCome[k], toCome[i]]; }
    phase = 'intro'; t = 0; next = 0.4; nightPaint = 0; visitors.length = 0;
    tell('night');
  }
  // Where somebody is now: in the bush, looking over it, or on the way to the statue
  function at(v) {
    const spot = SPOTS[v.spot];
    if (v.phase === 'hide') return { x: spot.x, y: spot.y - 8 };
    if (v.phase === 'peek') return { x: spot.x, y: spot.y - 15 };
    const k = Math.min(1, v.t / NIGHTS[night].dash), side = Math.sign(spot.x - STATUE.x) * 16;
    return { x: spot.x + (STATUE.x + side - spot.x) * k, y: spot.y - 8 + (STATUE.y - spot.y) * k };
  }
  const lose = (reason) => { phase = 'lost'; t = 0; why = reason; tell('lost', { why }); };

  startNight();
  return {
    at,
    update(dt) {
      t += dt; cool = Math.max(0, cool - dt);
      if (phase === 'intro' && t >= INTRO) { phase = 'watch'; t = 0; }
      else if (phase === 'clear' && t >= CLEAR) {
        if (night + 1 < NIGHTS.length) { night++; startNight(); } else { phase = 'won'; t = 0; tell('won'); }
      }
      if (phase !== 'watch') return;
      const plan = NIGHTS[night];
      if (toCome.length && (next -= dt) <= 0) {
        const free = SPOTS.map((_, i) => i).filter((i) => !visitors.some((v) => v.spot === i));
        if (free.length) {
          visitors.push({ kind: toCome.pop(), spot: free[Math.floor(random() * free.length)], phase: 'hide', t: 0, wait: plan.hide * (0.75 + random() * 0.5) });
          next = plan.every * (0.75 + random() * 0.5);
          tell('rustle');
        }
      }
      for (let i = visitors.length - 1; i >= 0; i--) {
        const v = visitors[i];
        v.t += dt;
        if (v.phase === 'hide' && v.t >= v.wait) { v.phase = 'peek'; v.t = 0; tell('peek'); }
        else if (v.phase === 'peek' && v.t >= plan.peek) {
          if (v.kind === 'bruin') { v.phase = 'dash'; v.t = 0; tell('dash'); } else visitors.splice(i, 1); // thought better of it
        } else if (v.phase === 'dash' && v.t >= plan.dash) {
          visitors.splice(i, 1);
          paint++; nightPaint++; counts.missed++;
          tell('splat', { x: STATUE.x, y: STATUE.y - 40 });
          if (paint >= PAINT) { lose('paint'); return; }
        }
      }
      if (!toCome.length && !visitors.length) {
        phase = 'clear'; t = 0;
        if (!nightPaint) score += POINTS.clean * (night + 1);
        if (paint) paint--; // the morning crew scrubs some of it off
        tell('clear', { clean: !nightPaint });
      }
    },
    // Shout at whoever is at x, y. -> 'caught', 'wrong', 'whiff' or null (still catching breath)
    grab(x, y) {
      if (phase !== 'watch' || cool > 0) return null;
      cool = COOL;
      let best = null, near = Infinity;
      for (const v of visitors) { const p = at(v), d = Math.hypot(p.x - x, p.y - y); if (d < REACH[v.phase] && d < near) { best = v; near = d; } }
      if (!best) { tell('whiff', { x, y }); return 'whiff'; }
      const p = at(best);
      visitors.splice(visitors.indexOf(best), 1);
      if (best.kind === 'bruin') {
        const points = POINTS[best.phase] * (night + 1);
        score += points; counts.caught++; if (best.phase === 'hide') counts.early++;
        tell('caught', { ...p, points, early: best.phase === 'hide' });
        return 'caught';
      }
      score = Math.max(0, score + POINTS.wrong); counts.wrong++; complaints++;
      tell('wrong', { ...p, kind: best.kind });
      if (complaints >= COMPLAINTS) lose('complaints');
      return 'wrong';
    },
    // What has happened since last asked, for sounds and effects
    take() { const list = events; events = []; return list; },
    visitors, counts,
    get night() { return night; }, get plan() { return NIGHTS[night]; }, get phase() { return phase; }, get t() { return t; }, get why() { return why; },
    get paint() { return paint; }, get complaints() { return complaints; }, get score() { return score; },
    get over() { return phase === 'lost' || phase === 'won'; },
  };
}
