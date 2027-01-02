// The orientation pamphlet: a folded leaflet shown over the campus the first time a player is put down there,
// and again from the help panel. Cover, then inside (controls, map, things to do), then turned over (landmarks,
// facts). Any key closes it; on a phone its panels are swiped sideways. It only shows itself: hud.js counts it as
// help being open (so the game holds still under it), and main.js says when.
// Its pictures are in public/pamphlet/ (screenshots of the game in three inks, the map drawn from the game's own
// data, and the headings, drawn as pictures so that no font has to be loaded).
import { BOUNDS } from '../projection.js';

const SEEN = 'uscsim.pamphlet.v1'; // localStorage: this browser has had its first visit
let seenNow = false; // where storage is blocked: at least only once a visit to the page
export function pamphletSeen() { try { return seenNow || localStorage.getItem(SEEN) === '1'; } catch { return seenNow; } }
function markSeen() { seenNow = true; try { localStorage.setItem(SEEN, '1'); } catch { /* not kept */ } }

const PICTURES = '/pamphlet/';
const WIDTH = 1200, HEIGHT = 720; // the open leaflet, before it is scaled to the window
const BAR = 76; // the strip of buttons under it
const SMALL = '(max-width: 760px), (max-height: 520px)'; // one panel at a time

// The numbered places on the map, in scene meters. side: where the name goes (right if not given)
const PLACES = [
  [1, 'Tommy Trojan', 0, 0, 'left'], [2, 'Bovard', -4, -62, 'left'], [3, 'Doheny', 158, 44], [4, 'Tutor Center', -92, 60, 'left'],
  [5, 'Cinematic Arts', -115, -323, 'left'], [6, 'USC Village', 25, -540], [7, 'Coliseum', -240, 722], [8, 'Alumni House', 241, 117, 'under'],
];
const at = (x, z) => `left:${(((x - BOUNDS.minX) / (BOUNDS.maxX - BOUNDS.minX)) * 100).toFixed(2)}%;top:${(((z - BOUNDS.minZ) / (BOUNDS.maxZ - BOUNDS.minZ)) * 100).toFixed(2)}%`;
const keys = (names) => names.split(' ').map((k) => `<kbd>${k}</kbd>`).join(' ');
const rows = (list) => `<dl>${list.map(([k, text]) => `<dt>${k}</dt><dd>${text}</dd>`).join('')}</dl>`;
const title = (file, text, width) => `<h2><img src="${PICTURES}title-${file}.png" alt="${text}" width="${width}"></h2>`;

const KEYBOARD = `
  ${rows([[keys('W A S D'), 'Walk'], [keys('Shift Space'), 'Sprint, jump'], [keys('Click'), 'Look around with the mouse or trackpad'], [keys('E'), 'Open doors, talk to students, play']])}
  <p class="tip"><b>Tight space?</b> Scroll in until you are in first person. Scroll out to step back again.</p>
  <h3>Electric scooter</h3>${rows([[keys('B'), `Call it to you, then ${keys('E')} to get on`], [keys('R'), 'Change speed: Eco, Sport, Sports +']])}
  <h3>Drone</h3>${rows([[keys('Tab'), 'Take off, and land again'], [keys('E Q'), 'Up, down']])}
  <h3>Any time</h3>${rows([[keys('/ P'), 'Online: chat, and players near you (mute or block)'], [keys('M N'), 'Hide or resize the corner map'], [keys('Esc'), 'Help, settings and this pamphlet']])}`;
const TOUCH = `
  ${rows([['Left thumb', 'Walk'], ['Drag right', 'Look around'], [keys('Jump'), 'Jump'], [keys('Run'), 'Sprint until you tap it again'], [keys('Talk'), 'Open doors, talk to students, play']])}
  <p class="tip"><b>Tight space?</b> Spread two fingers on the right until you are in first person. Pinch to step back again.</p>
  <h3>Electric scooter</h3>${rows([[keys('Scooter'), `Call it to you, then ${keys('Ride')} to get on`], [keys('Mode'), 'Change speed: Eco, Sport, Sports +']])}
  <h3>Drone</h3>${rows([[keys('Drone'), 'Take off'], [keys('Up Down'), 'Climb, descend'], [keys('Land'), 'Back to your feet']])}
  <h3>Any time</h3>${rows([[keys('?'), 'Help, settings and this pamphlet']])}`;

const GAMES = [
  ['Play in the marching band', 'Join the formation on Hahn Plaza and hit the notes.'],
  ['Guard Tommy Trojan', 'Keep the Bruins off him at the arcade cabinet beside the statue.'],
  ['Ride Traveler', 'Wake his statue on Hahn Plaza, then gallop and jump.'],
  ['Go scooter bowling', 'Ride into students to start a streak.'],
  ['Outrun DPS', 'Hit five students in one streak and the chase is on.'],
];
const SIGHTS = [
  ['tommy', 1, 'Tommy Trojan', 'The heart of campus, and the place to meet.'],
  ['bovard', 2, 'Bovard', 'The brick tower over Trousdale. Go inside.'],
  ['cinema', 5, 'Cinematic Arts', 'Courtyards that look like a studio lot.'],
  ['village', 6, 'USC Village', 'The clock tower, the fountain and a dining hall.'],
  ['coliseum', 7, 'The Coliseum', 'A long walk south, or a short flight.'],
];
// [picture, what it says, its width, the rest of the sentence]
const FACTS = [
  ['1880', '1880', 73, 'USC opened with 53 students and 10 teachers. Widney Alumni House, its first building, is still standing.'],
  ['1930', '1930', 73, 'Tommy Trojan was unveiled for the university’s 50th birthday.'],
  ['3', '3', 18, 'Olympics for the Coliseum: 1932, 1984 and, next, 2028.'],
  ['1961', '1961', 74, 'Traveler first galloped at a USC football game.'],
  ['1e', '1 “e”', 75, 'is missing from “Shakespear” on the base of the Hecuba statue in USC Village.'],
  ['8x', '8×', 33, 'Time here runs eight times as fast. A whole day takes three hours.'],
  ['400', '400', 53, 'simulated students each have their own day of classes, lunch and study. Ask one where they are going.'],
];

const HTML = `
  <div class="shade"></div>
  <div class="stage"><div class="sheet" data-side="cover">
    <div class="leaf a">
      <section class="face controls">${title('controls', 'Getting around', 264)}<div class="by-keys">${KEYBOARD}</div><div class="by-touch">${TOUCH}</div></section>
      <section class="face back cover"><div class="red"></div>${title('cover', 'Your campus orientation', 306)}
        <img class="art" src="${PICTURES}cover.jpg" alt="A student on an electric scooter passing Tommy Trojan and Bovard tower">
        <p>Map, controls and things to do</p></section>
    </div>
    <div class="leaf b">
      <section class="face map"><header>${title('map', 'Campus map', 181)}<span>North is up</span></header>
        <div class="plan">${PLACES.map(([n, name, x, z, side = '']) => `<div class="pin ${side}" style="${at(x, z)}"><b>${n}</b><i>${name}</i></div>`).join('')}
          <div class="pin you" hidden><b></b><i>You are here</i></div><small>© OpenStreetMap contributors</small></div></section>
      <section class="face back facts">${title('facts', 'Fun facts', 165)}
        <ul>${FACTS.map(([file, text, width, rest]) => `<li><img src="${PICTURES}fact-${file}.png" alt="${text}" width="${width}"><p>${rest}</p></li>`).join('')}</ul></section>
    </div>
    <div class="leaf c">
      <section class="face games">${title('games', 'Things to do', 217)}<img class="art" src="${PICTURES}band.png" alt="The marching band on Hahn Plaza">
        <ul>${GAMES.map(([name, text]) => `<li><h3>${name}</h3>${text}</li>`).join('')}</ul>
        <div class="also"><h3>Or just wander</h3>Go inside: white marks on the corner map are doors. Fly over the Coliseum. Watch the sun set from Alumni Park.</div></section>
      <section class="face back sights">${title('sights', 'Landmarks to see', 322)}
        <ul>${SIGHTS.map(([file, n, name, text]) => `<li><img src="${PICTURES}${file}.png" alt=""><div><h3><b>${n}</b> ${name}</h3>${text}</div></li>`).join('')}</ul>
        <p>Also on the map: <b>3</b> Doheny Library, <b>4</b> Tutor Campus Center, <b>8</b> Widney Alumni House.</p></section>
    </div>
  </div></div>
  <div class="bar"><button type="button" class="open main">Open the pamphlet</button><button type="button" class="turn" hidden>Turn it over</button><button type="button" class="go">Start exploring <small>any key</small></button></div>`;

const FOLD = 'transform .8s cubic-bezier(.6,.05,.25,1)';
const CSS = `
  .pamphlet { --gold: #E2A62E; --red: #8F1B1B; --ink: #2A1A16; --pale: #F6DFA4; position: fixed; inset: 0; z-index: 25; overflow: hidden;
    color: var(--ink); font: 450 14px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; text-align: left; outline: none; }
  .pamphlet[hidden], .pamphlet [hidden] { display: none !important; }
  .pamphlet, .pamphlet * { box-sizing: border-box; min-width: 0; }
  .pamphlet h2, .pamphlet h3, .pamphlet p, .pamphlet ul, .pamphlet dl, .pamphlet dd { margin: 0; padding: 0; }
  .pamphlet ul { list-style: none; } .pamphlet img { display: block; max-width: 100%; }
  .pamphlet h2 { flex: none; } .pamphlet h2 img { height: auto; }
  .pamphlet h3 { font: 800 15.5px/1.2 system-ui, -apple-system, "Segoe UI", sans-serif; }
  .pamphlet .shade { position: absolute; inset: 0; background: rgba(24,10,8,.62); }
  .pamphlet .stage { position: absolute; inset: 0 0 ${BAR}px; display: grid; place-items: center; perspective: 2600px; }
  .pamphlet .sheet { position: relative; width: ${WIDTH}px; height: ${HEIGHT}px; transform-style: preserve-3d; transition: ${FOLD}; }
  .pamphlet .leaf { position: absolute; top: 0; width: 400px; height: ${HEIGHT}px; transform-style: preserve-3d; transition: ${FOLD}; }
  .pamphlet .a { left: 0; transform-origin: 100% 50%; } .pamphlet .b { left: 400px; } .pamphlet .c { left: 800px; transform-origin: 0 50%; }
  .pamphlet .sheet[data-side=cover] .a { transform: translateZ(2px) rotateY(179.9deg); } /* folded over the middle, the cover on its back */
  .pamphlet .sheet[data-side=cover] .c { transform: translateZ(1px) rotateY(-179.9deg); }
  .pamphlet .face { position: absolute; inset: 0; overflow: hidden; backface-visibility: hidden; -webkit-backface-visibility: hidden; padding: 28px 26px; display: flex; flex-direction: column; }
  .pamphlet .back { transform: rotateY(180deg); }
  .pamphlet .face::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(90deg, rgba(42,26,22,.2), transparent 5%, transparent 95%, rgba(42,26,22,.14)); }

  .pamphlet .cover { background: var(--gold); padding: 0; cursor: pointer; }
  .pamphlet .cover h2 { padding: 38px 26px 0; }
  .pamphlet .cover .red { position: absolute; inset: 196px 0 0; margin-top: 80%; background: #8F1B19; }
  .pamphlet .cover .art { position: absolute; left: 0; top: 196px; width: 100%; -webkit-mask: linear-gradient(transparent, #000 12%, #000 90%, transparent); mask: linear-gradient(transparent, #000 12%, #000 90%, transparent); }
  .pamphlet .cover p { position: absolute; left: 26px; right: 26px; bottom: 30px; color: var(--pale); font-weight: 600; text-align: center; }

  .pamphlet .controls { background: var(--red); color: var(--pale); }
  .pamphlet .controls h3 { color: var(--gold); margin: 17px 0 6px; padding-top: 11px; border-top: 2px solid rgba(226,166,46,.45); }
  .pamphlet dl { display: grid; grid-template-columns: 128px 1fr; gap: 6px 12px; align-items: center; }
  .pamphlet .controls h2 + div { margin-top: 14px; }
  .pamphlet dt { font-weight: 700; } .pamphlet dd { line-height: 1.25; }
  .pamphlet kbd { display: inline-block; min-width: 25px; padding: 2px 7px 3px; border-radius: 5px; background: var(--pale); color: var(--ink); box-shadow: 0 2px 0 var(--ink);
    font: 800 12.5px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; text-align: center; }
  .pamphlet .controls .tip { margin-top: 13px; padding: 11px 13px; background: var(--gold); color: var(--ink); border-radius: 6px; }
  .pamphlet .by-touch, body.touch-device .pamphlet .by-keys { display: none; }
  body.touch-device .pamphlet .by-touch { display: block; margin-top: 14px; }

  .pamphlet .map { padding: 0; background: #F2C14A; }
  .pamphlet header { height: 62px; padding: 0 20px; display: flex; align-items: center; justify-content: space-between; background: var(--ink); flex: none; }
  .pamphlet header span { font-weight: 800; font-size: 13px; color: var(--pale); }
  .pamphlet .plan { position: relative; flex: none; width: 100%; aspect-ratio: ${(BOUNDS.maxX - BOUNDS.minX).toFixed(1)} / ${(BOUNDS.maxZ - BOUNDS.minZ).toFixed(1)}; background: url(${PICTURES}map.png) center / 100% 100%; }
  .pamphlet .plan small { position: absolute; left: 6px; bottom: 5px; padding: 1px 5px; border-radius: 3px; background: var(--pale); font-size: 10.5px; }
  .pamphlet .pin { position: absolute; width: 0; height: 0; }
  .pamphlet .pin b { position: absolute; left: -10px; top: -10px; width: 20px; height: 20px; border-radius: 50%; background: var(--ink); color: var(--gold); font-size: 12px; line-height: 20px; text-align: center; box-shadow: 0 0 0 2px var(--pale); }
  .pamphlet .pin i { position: absolute; top: -10px; left: 14px; padding: 0 7px; border-radius: 4px; background: var(--pale); font: 800 12px/20px system-ui, -apple-system, "Segoe UI", sans-serif; white-space: nowrap; }
  .pamphlet .pin.left i { left: auto; right: 14px; }
  .pamphlet .pin.under i { top: 13px; left: 0; transform: translateX(-50%); }
  .pamphlet .pin.you { z-index: 1; }
  .pamphlet .pin.you b { background: #fff; box-shadow: 0 0 0 4px var(--red); width: 12px; height: 12px; left: -6px; top: -6px; }
  .pamphlet .pin.you i { background: var(--red); color: #fff; top: -34px; left: 2px; }
  .pamphlet .pin.you.left i { left: auto; right: 2px; } .pamphlet .pin.you.low i { top: 14px; }

  .pamphlet .games { background: var(--pale); }
  .pamphlet .games .art { flex: none; width: calc(100% + 52px); max-width: none; margin: 14px -26px 12px; height: 196px; object-fit: cover; }
  .pamphlet .games li { padding: 7px 0; border-top: 2px solid var(--gold); line-height: 1.32; }
  .pamphlet .games li:first-child { border: 0; padding-top: 0; } .pamphlet .games li h3 { color: var(--red); }
  .pamphlet .also { margin: auto -26px -28px; padding: 12px 26px 24px; background: var(--gold); font-size: 13.5px; } .pamphlet .also h3 { margin-bottom: 3px; }

  .pamphlet .sights { background: var(--pale); }
  .pamphlet .sights ul { margin: 14px 0 12px; display: grid; gap: 9px; flex: 1; }
  .pamphlet .sights li { display: grid; grid-template-columns: 112px 1fr; gap: 13px; align-items: center; line-height: 1.3; font-size: 13.5px; }
  .pamphlet .sights li img { width: 112px; height: 88px; object-fit: cover; object-position: 50% 30%; border-radius: 4px; } .pamphlet .sights h3 b { color: var(--red); }

  .pamphlet .facts { background: var(--ink); color: var(--pale); }
  .pamphlet .facts ul { margin-top: 14px; flex: 1; display: flex; flex-direction: column; justify-content: space-between; }
  .pamphlet .facts li { display: grid; grid-template-columns: 78px 1fr; gap: 16px; align-items: center; line-height: 1.34; } .pamphlet .facts li img { justify-self: end; }

  .pamphlet .bar { position: absolute; inset: auto 0 0; height: ${BAR}px; display: flex; gap: 10px; align-items: center; justify-content: center; padding: 0 16px 10px; background: rgba(24,10,8,.8); }
  .pamphlet button { min-height: 44px; padding: 0 20px; border: 0; border-radius: 6px; font: 800 15px/1 system-ui, -apple-system, "Segoe UI", sans-serif; cursor: pointer; background: var(--pale); color: var(--ink); }
  .pamphlet button.main { background: var(--gold); } .pamphlet button:hover { background: #fff; } .pamphlet button:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
  .pamphlet button small { margin-left: 6px; font-weight: 600; font-size: 13px; opacity: .75; }
  body.touch-device .pamphlet button small { display: none; }

  /* Phones and small windows: one panel at a time, swiped (or scrolled) sideways */
  @media ${SMALL} {
    .pamphlet .stage { display: block; perspective: none; }
    .pamphlet .sheet { width: 100%; height: 100%; display: flex; overflow-x: auto; scroll-snap-type: x mandatory; gap: 12px; padding: 14px; transition: none; }
    .pamphlet .leaf { display: contents; }
    .pamphlet .face { position: relative; inset: auto; transform: none; flex: 0 0 min(100vw - 44px, 400px); height: 100%; overflow-y: auto; scroll-snap-align: center; border-radius: 6px; backface-visibility: visible; -webkit-backface-visibility: visible; }
    .pamphlet .face::after { display: none; } .pamphlet .face > * { flex-shrink: 0; }
    .pamphlet .cover { order: 0; cursor: default; } .pamphlet .controls { order: 1; } .pamphlet .map { order: 2; } .pamphlet .games { order: 3; } .pamphlet .sights { order: 4; } .pamphlet .facts { order: 5; }
    .pamphlet .also { margin-top: 12px; } .pamphlet .facts ul { flex: none; gap: 18px; }
    .pamphlet .open, .pamphlet .turn { display: none; }
  }
  @media (max-height: 520px) { .pamphlet .bar { height: 58px; padding-bottom: 6px; } .pamphlet .stage { bottom: 58px; } }
  @media (prefers-reduced-motion: reduce) { .pamphlet .sheet, .pamphlet .leaf { transition: none; } }
`;
const MODIFIERS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Fn']);

// onChange(open): it opened or closed
export function createPamphlet({ onChange = () => {} } = {}) {
  let root = null, sheet = null, find = null, side = 'cover', shown = false;
  const small = window.matchMedia(SMALL);

  // Built the first time it is wanted, which is also when its pictures load
  function prepare() {
    if (root) return;
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    root = document.createElement('div');
    root.className = 'pamphlet';
    root.hidden = true;
    root.tabIndex = -1;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Orientation pamphlet');
    root.innerHTML = HTML;
    document.body.appendChild(root);
    find = (selector) => root.querySelector(selector);
    sheet = find('.sheet');
    find('.open').addEventListener('click', () => turnTo('inside'));
    find('.cover').addEventListener('click', () => { if (!small.matches && side === 'cover') turnTo('inside'); });
    find('.turn').addEventListener('click', () => turnTo(side === 'inside' ? 'back' : 'inside'));
    find('.go').addEventListener('click', hide);
  }

  // Scaled to the window; closed, the one panel can be larger
  function place() {
    if (!shown) return;
    if (small.matches) { sheet.style.transform = ''; return; }
    const w = window.innerWidth - 40, h = (window.innerHeight - BAR - 32) / HEIGHT;
    const scale = side === 'cover' ? Math.min(h, w / 400, 1.4) * 0.94 : Math.min(h, w / WIDTH, 1.4);
    sheet.style.transform = `scale(${scale}) rotateY(${side === 'back' ? 180 : 0}deg)`;
  }
  function turnTo(next) {
    side = next;
    sheet.dataset.side = side;
    find('.open').hidden = side !== 'cover'; find('.turn').hidden = side === 'cover';
    find('.go').classList.toggle('main', side !== 'cover');
    place();
  }

  // you: { x, z }, where the player is
  function show(you = null) {
    if (shown) return;
    prepare();
    shown = true;
    root.hidden = false;
    const inside = !!you && you.x > BOUNDS.minX && you.x < BOUNDS.maxX && you.z > BOUNDS.minZ && you.z < BOUNDS.maxZ, pin = find('.you');
    pin.hidden = !inside;
    if (inside) {
      pin.style.cssText = at(you.x, you.z);
      pin.classList.toggle('left', you.x > BOUNDS.maxX - 280); // its label stays on the map
      pin.classList.toggle('low', you.z < BOUNDS.minZ + 110);
    }
    turnTo('cover');
    sheet.scrollLeft = 0;
    root.focus({ preventScroll: true });
    onChange(true);
  }
  function hide() {
    if (!shown) return;
    shown = false;
    root.hidden = true;
    markSeen();
    onChange(false);
  }

  // Any key closes it, and does nothing else. Not one still held down from before it appeared, nor a modifier or a
  // browser shortcut (a screenshot, say). First in line (capture), before the game's own keys.
  window.addEventListener('keydown', (event) => {
    if (!shown) return;
    event.stopImmediatePropagation();
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || MODIFIERS.has(event.key) || /^F\d/.test(event.code)) return;
    event.preventDefault();
    hide();
  }, true);
  window.addEventListener('resize', place);

  return { prepare, show, hide, get open() { return shown; }, get side() { return side; } };
}
