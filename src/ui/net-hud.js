// The multiplayer part of the game's interface, in the same liquid glass as
// the rest (glass.js): under the clock, top right, a small pill with the
// connection's state and how many are on campus, and a "New appearance"
// button; short notices in the bottom-middle stack ("Your appearance was
// changed…", "Reconnected"). Clicking the pill when disconnected tries again.
import { installGlass } from './glass.js';

const CSS = `
  .net-row { display: flex; gap: 8px; align-items: center; }
  .net-pill { display: flex; align-items: center; gap: 8px; padding: 6px 12px 6px 10px; border-radius: 999px; font-size: 13px; }
  .net-pill i { width: 8px; height: 8px; border-radius: 50%; background: #9ED9A8; box-shadow: 0 0 6px rgba(158,217,168,.7); flex: none; }
  .net-pill[data-status="connecting"] i, .net-pill[data-status="reconnecting"] i { background: var(--accent-gold); box-shadow: 0 0 6px rgba(230,211,161,.7); animation: net-pulse 1s ease-in-out infinite alternate; }
  .net-pill[data-status="disconnected"] i, .net-pill[data-status="full"] i, .net-pill[data-status="replaced"] i, .net-pill[data-status="outdated"] i { background: var(--accent-cardinal); box-shadow: 0 0 6px rgba(217,140,140,.7); }
  .net-pill.hud-glass-button { cursor: pointer; }
  @keyframes net-pulse { from { opacity: .45; } to { opacity: 1; } }
  .net-button { padding: 6px 12px; border-radius: 999px; font-size: 13px; }
  .net-button:disabled { opacity: .5; cursor: default; }
  .net-notice { order: 2; width: max-content; max-width: min(540px, 100%); padding: 9px 16px; white-space: normal;
    border-radius: var(--glass-radius-small); font-size: 13.5px; text-align: center; line-height: 1.45; }
  .net-notice::before { content: ''; display: inline-block; width: 7px; height: 7px; margin-right: 8px; border-radius: 50%; background: var(--accent-gold); vertical-align: 1px; }
  .net-pill, .net-button { white-space: nowrap; }
  @media (max-width: 560px) { .net-row { flex-wrap: wrap; justify-content: flex-end; max-width: 250px; } }
  @media (prefers-reduced-motion: reduce) { .net-pill i { animation: none !important; } }
`;

const LABEL = {
  connecting: 'Connecting…', reconnecting: 'Reconnecting…', disconnected: 'Offline · retry', full: 'Campus full · retry',
  replaced: 'Open in another tab', outdated: 'Reload to rejoin', idle: 'Offline',
};

// hud: the game's interface (hud.js). onRetry(), onNewAppearance(): what the buttons do
export function createNetHud({ hud, onRetry, onNewAppearance }) {
  installGlass();
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const row = document.createElement('div');
  row.className = 'net-row';
  const pill = document.createElement('button');
  pill.type = 'button';
  pill.className = 'net-pill hud-glass';
  pill.innerHTML = '<i></i><span></span>';
  pill.setAttribute('aria-live', 'polite');
  const look = document.createElement('button');
  look.type = 'button';
  look.className = 'net-button hud-glass hud-glass-button';
  look.textContent = 'New appearance';
  look.title = 'Get a new look (everyone on campus sees it)';
  row.append(pill, look);
  hud.mountCorner(row);
  const notice = document.createElement('div');
  notice.className = 'net-notice hud-glass';
  notice.hidden = true;
  notice.setAttribute('role', 'status');
  hud.stack.append(notice);
  let status = 'idle', online = 0, capacity = 0, noticeTimer = null, lookTimer = null;

  const retryable = () => ['disconnected', 'full'].includes(status);
  pill.addEventListener('click', () => { pill.blur(); if (retryable()) onRetry(); });
  look.addEventListener('click', () => {
    look.blur();
    if (status !== 'online' || look.disabled) return;
    look.disabled = true; // the server allows one change every few seconds
    clearTimeout(lookTimer);
    lookTimer = setTimeout(() => { look.disabled = false; }, 3000);
    onNewAppearance();
  });

  function render() {
    pill.dataset.status = status;
    pill.classList.toggle('hud-glass-button', retryable());
    pill.lastChild.textContent = status === 'online' ? `Online · ${online} on campus` : LABEL[status] ?? status;
    pill.title = status === 'online' ? `${online} of ${capacity} players on the campus` : '';
    look.hidden = status !== 'online';
  }
  render();

  return {
    setStatus(next) { status = next; render(); },
    setCount(count, cap = capacity) { online = count; capacity = cap; render(); },
    notify(text, seconds = 5) {
      notice.textContent = text; notice.hidden = false;
      clearTimeout(noticeTimer);
      noticeTimer = setTimeout(() => { notice.hidden = true; }, seconds * 1000);
    },
    setVisible(visible) { row.hidden = !visible; },
    get text() { return pill.textContent; },
    get noticeText() { return notice.hidden ? '' : notice.textContent; },
    newAppearanceButton: look, pill,
    row, // (the chat's buttons go here too)
  };
}
