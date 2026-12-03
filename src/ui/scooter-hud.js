// What the scooter shows on screen: the "Press B" message for the first
// moments of exploring, the E prompts for getting on and off, a short notice
// (no room for it here), and while riding a compact panel with the mode, the
// speed, and how to change mode. Styled like the rest of the interface
// (ui/glass.js): liquid glass, quiet keycaps, a muted accent for the mode.
import { installGlass } from './glass.js';

const MPH = 2.23694; // miles an hour in a meter a second

const CSS = `
  .scooter-banner { order: 2; padding: 9px 16px; border-radius: var(--glass-radius-small); font-size: 14px; white-space: nowrap; transition: opacity .4s; }
  .scooter-banner.out { opacity: 0; }
  .scooter-prompt { order: 3; padding: 6px 12px 6px 8px; border-radius: 999px; font-size: 13.5px; white-space: nowrap;
    display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 4px; }
  .scooter-prompt .gap { display: inline-block; width: 10px; height: 14px; margin: 0 6px; border-left: 1px solid rgba(255,255,255,.22); }
  .scooter-panel { position: fixed; left: 14px; bottom: 14px; width: 168px; box-sizing: border-box; padding: 11px 14px 12px;
    border-radius: var(--glass-radius); pointer-events: none; font-variant-numeric: tabular-nums; --mode: var(--accent-eco); }
  .scooter-panel[data-mode="1"] { --mode: var(--accent-sport); }
  .scooter-panel[data-mode="2"] { --mode: var(--accent-plus); }
  .scooter-panel .top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .scooter-panel .mode { font-size: 12px; font-weight: 650; letter-spacing: .1em; text-transform: uppercase; color: var(--mode); transition: color .3s; }
  .scooter-panel .pips { display: flex; gap: 4px; }
  .scooter-panel .pips i { width: 12px; height: 5px; border-radius: 3px; background: rgba(255,255,255,.16); box-shadow: inset 0 0 0 1px rgba(255,255,255,.10); transition: background .3s, box-shadow .3s; }
  .scooter-panel .pips i.on { background: var(--mode); box-shadow: 0 0 6px color-mix(in srgb, var(--mode) 55%, transparent); }
  .scooter-panel .speed { margin-top: 6px; font-size: 30px; font-weight: 650; line-height: 1; letter-spacing: -.01em; }
  .scooter-panel .speed small { font-size: 12px; font-weight: 600; color: var(--glass-text-soft); margin-left: 5px; letter-spacing: .02em; }
  .scooter-panel .metric { margin-top: 3px; font-size: 11.5px; color: var(--glass-text-soft); }
  .scooter-panel .keys { margin-top: 9px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,.12); font-size: 12px; color: var(--glass-text-soft); }
`;

// root: the HUD's root (so all of this hides with the HUD); stack: its bottom-middle stack (else root); modes: SCOOTER.modes
export function createScooterHud({ root, stack = root, modes }) {
  installGlass();
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const make = (className, html = '', parent = root) => { const el = document.createElement('div'); el.className = `${className} hud-glass`; el.innerHTML = html; el.hidden = true; parent.appendChild(el); return el; };

  const banner = make('scooter-banner', 'Press <kbd>B</kbd> for electric scooter.', stack);
  banner.setAttribute('role', 'status');
  const prompt = make('scooter-prompt', '', stack);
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
        panel.dataset.mode = String(lastMode); // the mode's own muted accent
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
