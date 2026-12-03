// What the scooter shows on screen: the "Press B" message for the first
// moments of exploring, the E prompts for getting on and off, a short notice
// (no room for it here), and while riding a compact panel with the mode, the
// speed, and how to change mode. Styled like the rest of the interface
// (hud.js, speech.js): dark glass, white text, gold keys.
import { GOLD, CARDINAL } from '../config.js';

const MPH = 2.23694; // miles an hour in a meter a second

const CSS = `
  .scooter-banner { position: fixed; left: 50%; bottom: 140px; transform: translateX(-50%); padding: 9px 18px;
    background: rgba(16,18,24,.72); border: 1px solid rgba(255,255,255,.2); border-bottom: 2px solid ${GOLD}; border-radius: 10px;
    font: 600 15px system-ui, sans-serif; color: #fff; pointer-events: none; white-space: nowrap; transition: opacity .4s; }
  .scooter-banner.out { opacity: 0; }
  .scooter-prompt { position: fixed; left: 50%; bottom: 92px; transform: translateX(-50%); padding: 7px 14px;
    background: rgba(16,18,24,.66); border: 1px solid rgba(255,255,255,.18); border-radius: 999px;
    font: 600 14px system-ui, sans-serif; color: #fff; pointer-events: none; white-space: nowrap; }
  .scooter-banner kbd, .scooter-prompt kbd, .scooter-panel kbd { display: inline-block; min-width: 18px; padding: 1px 6px; margin: 0 1px; border-radius: 4px;
    background: ${GOLD}; color: #1a1a1a; font: 700 13px system-ui, sans-serif; text-align: center; }
  .scooter-prompt .gap { display: inline-block; width: 14px; }
  .scooter-panel { position: fixed; left: 14px; bottom: 14px; min-width: 150px; padding: 9px 12px 10px;
    background: rgba(16,18,24,.7); border: 1px solid rgba(255,255,255,.18); border-left: 3px solid ${CARDINAL}; border-radius: 10px;
    font: 600 13px system-ui, sans-serif; color: #fff; pointer-events: none; font-variant-numeric: tabular-nums; }
  .scooter-panel .top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .scooter-panel .mode { font-size: 14px; letter-spacing: .03em; text-transform: uppercase; color: ${GOLD}; }
  .scooter-panel .pips { display: flex; gap: 4px; }
  .scooter-panel .pips i { width: 14px; height: 6px; border-radius: 3px; background: rgba(255,255,255,.22); }
  .scooter-panel .pips i.on { background: ${GOLD}; }
  .scooter-panel .speed { margin-top: 4px; font-size: 26px; font-weight: 700; line-height: 1.05; }
  .scooter-panel .speed small { font-size: 13px; font-weight: 600; opacity: .75; margin-left: 4px; }
  .scooter-panel .metric { font-size: 12px; opacity: .7; }
  .scooter-panel .keys { margin-top: 6px; font-size: 12px; opacity: .9; }
`;

// root: the HUD's root (so all of this hides with the HUD); modes: SCOOTER.modes
export function createScooterHud({ root, modes }) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const make = (className, html = '') => { const el = document.createElement('div'); el.className = className; el.innerHTML = html; el.hidden = true; root.appendChild(el); return el; };

  const banner = make('scooter-banner', 'Press <kbd>B</kbd> for electric scooter.');
  banner.setAttribute('role', 'status');
  const prompt = make('scooter-prompt');
  const panel = make('scooter-panel', `
    <div class="top"><span class="mode"></span><span class="pips">${modes.map(() => '<i></i>').join('')}</span></div>
    <div class="speed"><span class="mph">0</span><small>mph</small></div>
    <div class="metric"><span class="ms">0.0</span> m/s</div>
    <div class="keys"><kbd>R</kbd> change mode</div>`);
  const modeText = panel.querySelector('.mode'), pips = [...panel.querySelectorAll('.pips i')];
  const mphText = panel.querySelector('.mph'), msText = panel.querySelector('.ms');

  let promptKind = null, notice = null, noticeUntil = 0, clock = 0, lastMode = -1, lastSpeed = -1;
  const PROMPTS = {
    mount: '<kbd>E</kbd> Ride scooter',
    riding: '<kbd>E</kbd> Get off<span class="gap"> </span><kbd>Space</kbd> Jump off',
  };

  // Every frame. state: { banner, prompt: null | 'mount' | 'riding', riding: { modeIndex, speed } | null }
  function update(dt, { banner: showBanner = false, prompt: kind = null, riding = null } = {}) {
    clock += dt;
    banner.hidden = !showBanner;
    if (notice && clock >= noticeUntil) notice = null;
    const wanted = notice ? `notice:${notice}` : kind;
    if (wanted !== promptKind) {
      promptKind = wanted;
      prompt.hidden = !wanted;
      if (wanted) prompt.innerHTML = notice ?? PROMPTS[kind];
    }
    panel.hidden = !riding;
    if (riding) {
      if (riding.modeIndex !== lastMode) {
        lastMode = riding.modeIndex;
        modeText.textContent = modes[lastMode].name;
        pips.forEach((pip, i) => pip.classList.toggle('on', i <= lastMode));
      }
      const speed = Math.abs(riding.speed);
      if (Math.abs(speed - lastSpeed) > 0.04) {
        lastSpeed = speed;
        mphText.textContent = Math.round(speed * MPH);
        msText.textContent = speed.toFixed(1);
      }
    }
  }

  return {
    update,
    // A short message in the prompt's place, e.g. when there is no room for the scooter (text may hold <kbd>)
    notify(html, seconds = 2.5) { notice = html; noticeUntil = clock + seconds; promptKind = null; },
    hide() { banner.hidden = true; prompt.hidden = true; panel.hidden = true; promptKind = null; },
    get bannerShown() { return !banner.hidden; },
    get promptText() { return prompt.hidden ? '' : prompt.textContent; },
    get panelText() { return panel.hidden ? '' : panel.textContent.replace(/\s+/g, ' ').trim(); },
  };
}
