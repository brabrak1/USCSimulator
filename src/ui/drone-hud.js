// What drone mode shows on screen: a compact flight panel at the bottom left
// (height above what is below, speed, the height limit) and short notices in
// the prompt's place, above the scooter message. Liquid glass like the scooter's panel (ui/glass.js).
import { DRONE } from '../config.js';
import { installGlass } from './glass.js';

const CSS = `
  .drone-panel { position: fixed; left: 14px; bottom: 14px; width: 168px; box-sizing: border-box; padding: 11px 14px 12px;
    border-radius: var(--glass-radius); pointer-events: none; font-variant-numeric: tabular-nums; }
  .drone-panel .title { font-size: 12px; font-weight: 650; letter-spacing: .1em; text-transform: uppercase; color: var(--accent-gold); }
  .drone-panel .alt { margin-top: 6px; font-size: 30px; font-weight: 650; line-height: 1; letter-spacing: -.01em; }
  .drone-panel .alt small { font-size: 12px; font-weight: 600; color: var(--glass-text-soft); margin-left: 5px; }
  .drone-panel .bar { position: relative; height: 4px; margin: 8px 0 4px; border-radius: 2px; background: rgba(255,255,255,.14); overflow: hidden; }
  .drone-panel .bar i { position: absolute; left: 0; top: 0; bottom: 0; background: rgba(255,255,255,.75); border-radius: 2px; transition: background .3s; }
  .drone-panel .bar.top i { background: var(--accent-cardinal); }
  .drone-panel .line { font-size: 11.5px; color: var(--glass-text-soft); }
  .drone-panel .keys { margin-top: 9px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,.12); font-size: 12px; color: var(--glass-text-soft); line-height: 1.6; }
  .drone-notice { order: 1; width: max-content; max-width: min(540px, 100%); padding: 9px 16px; white-space: normal;
    border-radius: var(--glass-radius-small); font-size: 13.5px; text-align: center; line-height: 1.45; }
  .drone-notice::before { content: ''; display: inline-block; width: 7px; height: 7px; margin-right: 8px; border-radius: 50%; background: var(--accent-cardinal); vertical-align: 1px; }
`;

export function createDroneHud({ root, stack = root }) {
  installGlass();
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const panel = document.createElement('div');
  panel.className = 'drone-panel hud-glass';
  panel.hidden = true;
  panel.innerHTML = `<div class="title">Drone</div>
    <div class="alt"><span class="a">0</span><small>m up</small></div>
    <div class="bar"><i></i></div>
    <div class="line"><span class="s">0.0</span> m/s · limit ${DRONE.ceiling} m</div>
    <div class="keys"><div><kbd>E</kbd><kbd>Q</kbd> up / down</div><div><kbd>Tab</kbd> land</div></div>`;
  const notice = document.createElement('div');
  notice.className = 'drone-notice hud-glass';
  notice.hidden = true;
  notice.setAttribute('role', 'status');
  root.append(panel);
  stack.append(notice);
  const altText = panel.querySelector('.a'), speedText = panel.querySelector('.s'), bar = panel.querySelector('.bar'), fill = bar.firstElementChild;
  let clock = 0, until = 0;

  // Every frame. flight: { altitude, height, speed, ceiling } while a drone, or null
  function update(dt, flight) {
    clock += dt;
    if (!notice.hidden && clock >= until) notice.hidden = true;
    panel.hidden = !flight;
    if (!flight) return;
    altText.textContent = Math.max(0, Math.round(flight.altitude));
    speedText.textContent = flight.speed.toFixed(1);
    fill.style.width = `${Math.min(100, (flight.height / DRONE.ceiling) * 100).toFixed(1)}%`;
    bar.classList.toggle('top', flight.ceiling);
  }

  return {
    update,
    notify(html, seconds = 3.5) { notice.innerHTML = html; notice.hidden = false; until = clock + seconds; },
    hide() { panel.hidden = true; notice.hidden = true; },
    get noticeText() { return notice.hidden ? '' : notice.textContent; },
    get panelText() { return panel.hidden ? '' : panel.textContent.replace(/\s+/g, ' ').trim(); },
  };
}
