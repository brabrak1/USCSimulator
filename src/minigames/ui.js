// What the minigames show over the campus: the streak panel and its banners,
// what flying students shout, the E prompt, and the card at
// the end of a game. Styled like the rest of the interface (ui/glass.js).
import * as THREE from 'three';
import { installGlass } from '../ui/glass.js';

const CSS = `
  .mg-streak { position: fixed; left: 14px; top: 14px; width: 262px; max-width: calc(100vw - 210px); box-sizing: border-box; padding: 10px 16px 12px;
    border-radius: var(--glass-radius); text-align: center; pointer-events: none; --tier: #fff; z-index: 4; font-variant-numeric: tabular-nums; }
  .mg-streak .row { display: flex; align-items: baseline; justify-content: space-between; }
  .mg-streak .hits { font-size: 34px; font-weight: 800; line-height: 1; color: var(--tier); }
  .mg-streak .hits small { font-size: 13px; font-weight: 650; margin-left: 5px; color: var(--glass-text-soft); }
  .mg-streak .points { font-size: 17px; font-weight: 700; }
  .mg-streak .tier { margin-top: 5px; font-size: 13px; font-weight: 750; letter-spacing: .05em; text-transform: uppercase; color: var(--tier); }
  .mg-streak .next { font-size: 11.5px; color: var(--glass-text-soft); }
  .mg-streak .bar { height: 5px; margin-top: 8px; border-radius: 3px; background: rgba(255,255,255,.16); overflow: hidden; }
  .mg-streak .bar i { display: block; height: 100%; width: 100%; background: var(--tier); transform-origin: 0 50%; }
  .mg-streak.kick { animation: mg-kick .22s ease-out; }
  @keyframes mg-kick { 0% { transform: scale(1.13) rotate(-1.2deg); } 100% { transform: none; } }
  .mg-banner { position: fixed; left: 50%; top: 24%; transform: translate(-50%, 0); text-align: center; pointer-events: none; z-index: 6; color: var(--tier, #FFCC00);
    font: 900 clamp(30px, 5.4vw, 62px)/1 Georgia, 'Times New Roman', serif; white-space: nowrap; -webkit-text-stroke: 1px rgba(0,0,0,.35);
    text-shadow: 0 3px 0 #7a0000, 0 6px 22px rgba(0,0,0,.6); }
  .mg-banner span { display: block; margin-top: 10px; font: 650 16px system-ui, sans-serif; color: #fff; -webkit-text-stroke: 0; text-shadow: 0 1px 4px rgba(0,0,0,.9); }
  .mg-banner.go { animation: mg-banner 2.1s ease-out forwards; }
  @keyframes mg-banner { 0% { opacity: 0; transform: translate(-50%, 0) scale(1.7); } 10% { opacity: 1; transform: translate(-50%, 0) scale(1); } 78% { opacity: 1; } 100% { opacity: 0; transform: translate(-50%, -18px); } }
  .mg-shout { position: fixed; left: 0; top: 0; padding: 4px 10px 5px; border-radius: 11px; background: #fff; color: #17181c; font: 750 13px/1.2 system-ui, sans-serif;
    white-space: nowrap; pointer-events: none; box-shadow: 0 2px 8px rgba(0,0,0,.35); z-index: 3; }
  .mg-shout b { color: #990000; margin-left: 6px; }
  .mg-prompt { order: 1; padding: 6px 12px 6px 8px; border-radius: 999px; font-size: 13.5px; white-space: nowrap; }
  .mg-card { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 330px; max-width: calc(100vw - 32px); box-sizing: border-box; padding: 20px 24px; border-radius: 18px; text-align: center;
    background: rgba(20,20,24,.88) !important; border-top: 4px solid #FFCC00 !important; z-index: 8; }
  .mg-card .over { padding: 0 26px; font-size: 11.5px; letter-spacing: .12em; text-transform: uppercase; color: var(--glass-text-soft); }
  .mg-card h2 { margin: 7px 0 3px; font: 800 28px/1.1 Georgia, 'Times New Roman', serif; color: #FFCC00; }
  .mg-card p { margin: 0 0 12px; font-weight: 500; }
  .mg-card dl { display: grid; grid-template-columns: 1fr auto; gap: 6px 14px; margin: 0 0 14px; text-align: left; font-variant-numeric: tabular-nums; }
  .mg-card dt { color: var(--glass-text-soft); } .mg-card dd { margin: 0; }
  .mg-card button { display: block; width: 100%; margin-top: 8px; padding: 9px 12px; border-radius: 11px; font: 650 14px system-ui, sans-serif; text-align: left; color: #fff; background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.22); }
  .mg-card button.close { position: absolute; top: 9px; right: 9px; width: 34px; height: 34px; margin: 0; padding: 0; border-radius: 50%; font-size: 17px; line-height: 1; text-align: center; }
  body.touch-ui .mg-card button.close { width: 44px; height: 44px; }
  .mg-card button:hover { background: rgba(255,255,255,.2); }
  .mg-card button small { display: block; margin: 2px 0 0 32px; font-weight: 500; color: var(--glass-text-soft); }
  .mg-chase { position: fixed; left: 14px; top: 126px; width: 262px; max-width: calc(100vw - 210px); box-sizing: border-box; padding: 9px 16px 12px; border-radius: var(--glass-radius); pointer-events: none; z-index: 4; font-variant-numeric: tabular-nums; }
  .mg-chase .row { display: flex; justify-content: space-between; align-items: baseline; font-weight: 750; font-size: 14px; }
  .mg-chase .say { margin-top: 3px; font-size: 12px; color: var(--glass-text-soft); }
  .mg-chase .bar { height: 7px; margin-top: 7px; border-radius: 4px; background: rgba(255,255,255,.16); overflow: hidden; }
  .mg-chase .bar i { display: block; height: 100%; }
  .mg-lights { position: fixed; inset: 0; pointer-events: none; z-index: 2; opacity: .55; transition: box-shadow .12s linear; }
  .mg-chase[hidden], .mg-lights[hidden], .mg-streak[hidden], .mg-card[hidden], .mg-prompt[hidden] { display: none; }
`;
const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function createMinigameUi({ hud, camera }) {
  installGlass();
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const make = (className, parent = hud.root) => { const el = document.createElement('div'); el.className = className; el.hidden = true; parent.appendChild(el); return el; };
  const restart = (el, name) => { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); };

  // ---------- the streak ----------
  const streakEl = make('mg-streak hud-glass');
  streakEl.innerHTML = '<div class="row"><span class="hits"></span><span class="points"></span></div><div class="tier"></div><div class="next"></div><div class="bar"><i></i></div>';
  const [hitsEl, pointsEl, tierEl, nextEl, barEl] = ['.hits', '.points', '.tier', '.next', '.bar i'].map((s) => streakEl.querySelector(s));
  const banner = make('mg-banner');
  banner.setAttribute('role', 'status');

  // ---------- shouts: pinned over a moving point ----------
  const shouts = [], spot = new THREE.Vector3();

  const prompt = make('mg-prompt hud-glass', hud.stack);
  let promptHtml = null;
  const lights = make('mg-lights'), chaseEl = make('mg-chase hud-glass');
  chaseEl.innerHTML = '<div class="row"><span class="who"></span><span class="left"></span></div><div class="say"></div><div class="bar"><i></i></div>';
  const [whoEl, leftEl, sayEl, meterEl] = ['.who', '.left', '.say', '.bar i'].map((s) => chaseEl.querySelector(s));
  const card = make('mg-card hud-glass');
  let cardLeft = Infinity, choose = null, closed = null;
  card.addEventListener('pointerdown', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    event.preventDefault(); event.stopPropagation();
    if (button.dataset.id) choose?.(button.dataset.id); else dismiss();
  });
  const hideCard = () => { card.hidden = true; choose = closed = null; };
  // Closed by the player (its ✕, or the X key) rather than by the game
  const dismiss = () => { const then = closed; hideCard(); then?.(); };

  return {
    streak(s, tier, next) {
      hitsEl.innerHTML = `${s.hits}<small>${s.hits === 1 ? 'student' : 'students'}</small>`;
      pointsEl.textContent = s.score.toLocaleString('en-US');
      tierEl.textContent = tier.name;
      nextEl.textContent = next ? `${next.at - s.hits} more to ${next.name}` : 'There is nothing above this';
      streakEl.style.setProperty('--tier', tier.color);
      streakEl.hidden = false;
      restart(streakEl, 'kick');
    },
    streakLeft(share) { barEl.style.transform = `scaleX(${share.toFixed(3)})`; },
    hideStreak() { streakEl.hidden = true; },
    banner(title, line, color = '#FFCC00') {
      banner.innerHTML = `${escape(title)}<span>${escape(line)}</span>`;
      banner.style.setProperty('--tier', color);
      banner.hidden = false;
      restart(banner, 'go');
    },
    // at: a Vector3 that keeps moving; points: null for none
    shout(text, points, at, seconds = 1.8) {
      while (shouts.length >= 5) shouts.shift().el.remove();
      const el = document.createElement('div');
      el.className = 'mg-shout';
      el.innerHTML = `${escape(text)}${points === null ? '' : `<b>+${points}</b>`}`;
      hud.root.appendChild(el);
      shouts.push({ el, at, left: seconds });
    },
    prompt(html) { if (html === promptHtml) return; promptHtml = html; prompt.hidden = !html; prompt.innerHTML = html ?? ''; },
    // The DPS chase. view: { seen, hidden, held, left, units, flash } or null
    chase(view) {
      chaseEl.hidden = lights.hidden = !view;
      if (!view) return;
      whoEl.textContent = `DPS: ${view.units} ${view.units === 1 ? 'unit' : 'units'}`;
      leftEl.textContent = `shift ends ${Math.ceil(view.left)} s`;
      const grabbed = view.held > 0.02;
      sayEl.textContent = grabbed ? 'They have your sleeve! Go!' : view.seen ? 'Get out of their sight' : 'Lost you. Stay hidden...';
      meterEl.style.width = `${(grabbed ? view.held : view.hidden) * 100}%`; meterEl.style.background = grabbed ? '#FF5148' : '#A9D8B8';
      lights.style.boxShadow = `inset ${view.flash ? 60 : -60}px 0 90px -40px ${view.flash ? 'rgba(255,40,40,.75)' : 'rgba(50,110,255,.8)'}`;
    },
    // over: a small line above the title; rows: [[label, value]]; choices: [{ id, key, name, line }] with onChoose(id); seconds until it goes away
    card({ over = '', title, line = '', rows = [], choices = [], foot = '', onChoose = null, onClose = null, seconds = Infinity }) {
      card.innerHTML = `<button type="button" class="close" aria-label="Close">✕</button><div class="over">${escape(over)}</div><h2>${escape(title)}</h2><p>${escape(line)}</p>
        ${rows.length ? `<dl>${rows.map(([a, b]) => `<dt>${escape(a)}</dt><dd>${escape(b)}</dd>`).join('')}</dl>` : ''}
        ${choices.map((c) => `<button type="button" class="hud-glass-button" data-id="${c.id}"><kbd>${c.key}</kbd> ${escape(c.name)}<small>${escape(c.line)}</small></button>`).join('')}
        <div class="over" style="margin-top:12px;padding:0;text-transform:none;letter-spacing:0">${foot ? `${foot} · ` : ''}<kbd>X</kbd> to close</div>`;
      choose = onChoose; closed = onClose; cardLeft = seconds; card.hidden = false;
    },
    hideCard, dismiss,
    get cardOpen() { return !card.hidden; },
    update(dt) {
      if (!card.hidden && (cardLeft -= dt) <= 0) dismiss();
      for (let i = shouts.length - 1; i >= 0; i--) {
        const s = shouts[i];
        s.left -= dt;
        if (s.left <= 0) { s.el.remove(); shouts.splice(i, 1); continue; }
        spot.copy(s.at); spot.y += 0.9; spot.project(camera);
        const behind = spot.z > 1 || spot.z < -1;
        s.el.style.visibility = behind ? 'hidden' : '';
        if (!behind) { // kept whole on the screen, however far off it they fly
          const half = (s.wide ??= s.el.offsetWidth) / 2 + 8, x = (spot.x + 1) / 2 * window.innerWidth, y = (1 - spot.y) / 2 * window.innerHeight;
          s.el.style.transform = `translate(${Math.max(half, Math.min(window.innerWidth - half, x)).toFixed(1)}px, ${Math.max(40, Math.min(window.innerHeight - 8, y)).toFixed(1)}px) translate(-50%, -100%)`;
        }
        s.el.style.opacity = Math.min(1, s.left / 0.3);
      }
    },
  };
}
