// The name of the place just arrived at, shown for a few seconds near the
// top of the screen: the name, and the USC building code under it when there
// is one. One at a time, with a gentle fade; it never takes the pointer.
const CSS = `
  .place-title { position: fixed; left: 50%; top: 13%; transform: translate(-50%, 6px); text-align: center; pointer-events: none;
    color: #fff; opacity: 0; transition: opacity .9s ease, transform .9s ease; z-index: 5;
    text-shadow: 0 1px 3px rgba(0,0,0,.85), 0 0 18px rgba(0,0,0,.55); max-width: 80vw; }
  .place-title.shown { opacity: 1; transform: translate(-50%, 0); transition-duration: .5s; }
  .place-title .name { font: 500 24px Georgia, 'Times New Roman', serif; letter-spacing: .02em; }
  .place-title .rule { width: 46px; height: 2px; margin: 7px auto 6px; background: #FFCC00; opacity: .9; }
  .place-title .code { font: 600 11px system-ui, sans-serif; letter-spacing: .32em; text-transform: uppercase; opacity: .92; }
  @media (prefers-reduced-motion: reduce) { .place-title { transition-duration: .01s !important; } }
`;
export const TITLE_SECONDS = 4.2; // fade in, hold, fade out

export function createPlaceTitle(parent = document.body) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const box = document.createElement('div');
  box.className = 'place-title';
  box.setAttribute('role', 'status');
  box.innerHTML = '<div class="name"></div><div class="rule"></div><div class="code"></div>';
  parent.appendChild(box);
  const [name, rule, code] = box.children;
  let timer = null;
  return {
    show(place) {
      name.textContent = place.name;
      code.textContent = place.code ?? '';
      code.hidden = rule.hidden = !place.code;
      box.classList.add('shown');
      clearTimeout(timer);
      timer = setTimeout(() => box.classList.remove('shown'), (TITLE_SECONDS - 0.9) * 1000);
    },
    // At once, with no fade (help opened, or back to the menu)
    hide() { clearTimeout(timer); box.classList.remove('shown'); },
    get showing() { return box.classList.contains('shown'); },
    element: box,
  };
}
