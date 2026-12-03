// What drone mode shows on screen: a compact flight panel at the bottom left
// (height above what is below, speed, the height limit) and short notices in
// the prompt's place (no clear landing spot, for one), above the scooter message. Styled like the
// scooter's panel (scooter-hud.js): dark glass, white text, gold keys.
import { GOLD, CARDINAL, DRONE } from '../config.js';

const CSS = `
  .drone-panel { position: fixed; left: 14px; bottom: 14px; min-width: 150px; padding: 9px 12px 10px;
    background: rgba(16,18,24,.7); border: 1px solid rgba(255,255,255,.18); border-left: 3px solid ${GOLD}; border-radius: 10px;
    font: 600 13px system-ui, sans-serif; color: #fff; pointer-events: none; font-variant-numeric: tabular-nums; }
  .drone-panel .title { font-size: 14px; letter-spacing: .03em; text-transform: uppercase; color: ${GOLD}; }
  .drone-panel .alt { margin-top: 4px; font-size: 26px; font-weight: 700; line-height: 1.05; }
  .drone-panel .alt small { font-size: 13px; font-weight: 600; opacity: .75; margin-left: 4px; }
  .drone-panel .bar { position: relative; height: 5px; margin: 6px 0 2px; border-radius: 3px; background: rgba(255,255,255,.18); overflow: hidden; }
  .drone-panel .bar i { position: absolute; left: 0; top: 0; bottom: 0; background: ${GOLD}; border-radius: 3px; }
  .drone-panel .bar.top i { background: ${CARDINAL}; }
  .drone-panel .line { font-size: 12px; opacity: .8; }
  .drone-panel .keys { margin-top: 6px; font-size: 12px; opacity: .9; }
  .drone-panel kbd, .drone-notice kbd { display: inline-block; min-width: 18px; padding: 1px 6px; margin: 0 1px; border-radius: 4px;
    background: ${GOLD}; color: #1a1a1a; font: 700 13px system-ui, sans-serif; text-align: center; }
  .drone-notice { position: fixed; left: 50%; bottom: 190px; transform: translateX(-50%); max-width: min(560px, calc(100vw - 40px)); padding: 8px 16px;
    background: rgba(16,18,24,.78); border: 1px solid rgba(255,255,255,.2); border-bottom: 2px solid ${CARDINAL}; border-radius: 10px;
    font: 600 14px system-ui, sans-serif; color: #fff; pointer-events: none; text-align: center; }
`;

export function createDroneHud({ root }) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const panel = document.createElement('div');
  panel.className = 'drone-panel';
  panel.hidden = true;
  panel.innerHTML = `<div class="title">Drone</div>
    <div class="alt"><span class="a">0</span><small>m up</small></div>
    <div class="bar"><i></i></div>
    <div class="line"><span class="s">0.0</span> m/s · limit ${DRONE.ceiling} m</div>
    <div class="keys"><kbd>E</kbd> <kbd>Q</kbd> up / down · <kbd>Tab</kbd> land</div>`;
  const notice = document.createElement('div');
  notice.className = 'drone-notice';
  notice.hidden = true;
  notice.setAttribute('role', 'status');
  root.append(panel, notice);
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
