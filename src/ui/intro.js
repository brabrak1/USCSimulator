// Drives the loading screen and intro menu whose HTML and CSS live in
// index.html (so they show before this code has even arrived).
// States, set as data-state on #intro: loading, error, menu, connecting, neterror, covered, leaving, gone.
// connecting / neterror: joining the shared campus after Explore campus, and what went wrong (multiplayer).
// covered: the menu has gone and the dark fade covers the view (on the way to the starting map).
import { CREDITS } from '../credits.js';

// online: offer the shared campus (a display name, and "Play offline" beside it)
export function createIntro({ onExplore, onRetry, onPauseChange, onOffline = () => {}, online = false }) {
  const root = document.getElementById('intro');
  const find = (selector) => root.querySelector(selector);
  const bar = find('.intro-progress'), fill = bar.firstElementChild, status = find('.intro-status');
  const explore = find('.intro-explore'), openControls = find('.intro-open-controls'), retry = find('.intro-retry');
  const pause = find('.intro-pause'), caption = find('.intro-caption'), fade = find('.intro-fade');
  const controls = find('.intro-controls'), closeControls = find('.intro-close-controls');
  const nameField = find('.intro-name'), nameInput = find('.intro-name-input'), offline = find('.intro-offline'), onlineInfo = find('.intro-online');
  const netRetry = find('.intro-net-retry'), netOffline = find('.intro-net-offline');
  let paused = false;
  nameField.hidden = !online; offline.hidden = !online;
  try { nameInput.value = JSON.parse(localStorage.getItem('uscsim.guest.v1') ?? '{}').name ?? ''; } catch { /* no saved name */ }

  const creditLine = (credits) => credits.map((c) =>
    c.url ? `<a href="${c.url}" target="_blank" rel="noopener">${c.text}</a>` : c.text).join(' · ');
  find('.intro-credits').innerHTML = creditLine(CREDITS);

  // Only the buttons of the current screen can be reached with the keyboard
  function setState(state) {
    root.dataset.state = state;
    for (const [button, where] of [[explore, 'menu'], [openControls, 'menu'], [pause, 'menu'], [retry, 'error'], [nameInput, 'menu'], [offline, 'menu'], [netRetry, 'neterror'], [netOffline, 'neterror']]) {
      button.tabIndex = state === where ? 0 : -1;
    }
  }

  function showControls(show) {
    controls.hidden = !show;
    (show ? closeControls : openControls).focus(); // move focus in, and back out again
  }
  openControls.addEventListener('click', () => showControls(true));
  closeControls.addEventListener('click', () => showControls(false));
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !controls.hidden) showControls(false);
    // Keep Tab inside the open panel (it has a single button)
    if (event.key === 'Tab' && !controls.hidden) { event.preventDefault(); closeControls.focus(); }
  });
  explore.addEventListener('click', () => onExplore());
  offline.addEventListener('click', () => onOffline());
  netRetry.addEventListener('click', () => onExplore());
  netOffline.addEventListener('click', () => onOffline());
  nameInput.addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); onExplore(); } });
  retry.addEventListener('click', () => onRetry());
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.textContent = paused ? 'Resume' : 'Pause';
    pause.setAttribute('aria-pressed', String(paused));
    onPauseChange(paused);
  });

  return {
    // fraction: 0 to 1 of the real loading work done; null = not measurable yet
    setProgress(fraction, text) {
      bar.classList.toggle('unknown', fraction === null);
      if (fraction !== null) {
        fill.style.width = `${Math.round(fraction * 100)}%`;
        bar.setAttribute('aria-valuenow', String(Math.round(fraction * 100)));
      }
      if (text) status.textContent = text;
    },
    showLoading() { setState('loading'); },
    showError(message) {
      find('.intro-error-text').textContent = message;
      setState('error');
      retry.focus();
    },
    // The campus is ready behind the screen: dissolve to it and show the menu
    showMenu() {
      setState('menu');
      explore.focus({ preventScroll: true });
    },
    setCaption(text) { caption.textContent = text; },
    // The shared campus: the name typed, how many are there, joining, and what went wrong
    get name() { return nameInput.value.trim(); },
    setOnlineInfo(text) { onlineInfo.textContent = text; },
    showConnecting(text) { bar.classList.add('unknown'); status.textContent = text; setState('connecting'); },
    showNetError(message, { canRetry = true } = {}) {
      find('.intro-error-text').textContent = message;
      netRetry.hidden = !canRetry;
      setState('neterror');
      (canRetry ? netRetry : netOffline).focus();
    },
    // Darkens the view for a moment (used while the camera jumps). Resolves when dark.
    fadeOut(seconds) {
      fade.style.transitionDuration = `${seconds}s`;
      fade.style.opacity = '1';
      return new Promise((resolve) => setTimeout(resolve, seconds * 1000));
    },
    fadeIn(seconds) {
      fade.style.transitionDuration = `${seconds}s`;
      fade.style.opacity = '0';
    },
    setFade(amount) { fade.style.transitionDuration = '0s'; fade.style.opacity = String(amount); },
    // On to the starting map: the menu fades out as the view darkens. Resolves when dark.
    cover(seconds) {
      controls.hidden = true;
      fade.style.transitionDuration = `${seconds}s`;
      setState('covered');
      return new Promise((resolve) => setTimeout(resolve, seconds * 1000));
    },
    // Removed at once (the starting map now covers everything): the opening screen is never seen again
    dismiss() { controls.hidden = true; setState('gone'); },
    get state() { return root.dataset.state; },
    // Leaving for exploration: everything fades away, then is removed entirely
    leave(seconds) {
      controls.hidden = true;
      root.style.transitionDuration = `${seconds}s`;
      setState('leaving');
      return new Promise((resolve) => setTimeout(() => { setState('gone'); resolve(); }, seconds * 1000));
    },
    get controlsOpen() { return !controls.hidden; },
  };
}
