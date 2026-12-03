// The look shared by the gameplay HUD's small panels (scooter, drone, the
// hint line, the clock, the mode button): "liquid glass". A very light,
// neutral dark tint (the world shows through) under a soft white sheen, a strong backdrop blur, a thin
// light rim with a brighter top edge, and a soft shadow. Keys are shown as
// quiet keycaps (a hint to press a key, not a button to click). Accents are
// muted. Text keeps a faint shadow so it reads on bright pavement by day and
// on dark ground at night. Browsers without backdrop blur get a more solid
// tint instead. Added to the page once (hud.js calls installGlass).
const CSS = `
  :root {
    --glass-tint: rgba(18, 20, 26, .24);
    --glass-tint-solid: rgba(24, 26, 32, .74);
    --glass-sheen: linear-gradient(180deg, rgba(255,255,255,.13) 0%, rgba(255,255,255,.03) 42%, rgba(255,255,255,0) 100%);
    --glass-rim: rgba(255,255,255,.26);
    --glass-rim-top: rgba(255,255,255,.44);
    --glass-blur: blur(12px) saturate(140%) brightness(.9);
    --glass-shadow: 0 10px 30px rgba(0,0,0,.18), 0 2px 6px rgba(0,0,0,.12);
    --glass-radius: 16px;
    --glass-radius-small: 12px;
    --glass-text: #F5F6F8;
    --glass-text-soft: rgba(245,246,248,.72);
    --glass-text-shadow: 0 1px 2px rgba(0,0,0,.6), 0 0 8px rgba(0,0,0,.35);
    --glass-font: 600 13px/1.25 system-ui, -apple-system, "Segoe UI", sans-serif;
    --accent-gold: #E6D3A1;      /* muted Trojan gold */
    --accent-cardinal: #D98C8C;  /* muted cardinal */
    --accent-eco: #A9D8B8;       /* scooter modes: calm to lively */
    --accent-sport: #E9CB8F;
    --accent-plus: #EBA2A2;
  }
  .hud-glass {
    background: var(--glass-sheen), var(--glass-tint);
    -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
    border: 1px solid var(--glass-rim); border-top-color: var(--glass-rim-top);
    box-shadow: var(--glass-shadow), inset 0 1px 0 rgba(255,255,255,.10);
    color: var(--glass-text); text-shadow: var(--glass-text-shadow); font: var(--glass-font);
  }
  @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .hud-glass { background: var(--glass-sheen), var(--glass-tint-solid); }
  }
  /* A key to press: a small, quiet keycap set in the text (no hover, no pointer: it is not a button) */
  .hud-glass kbd {
    display: inline-block; min-width: 1.55em; padding: 1px 6px 2px; margin: 0 2px; box-sizing: border-box;
    border-radius: 6px; border: 1px solid rgba(255,255,255,.30); border-bottom-width: 2px; border-bottom-color: rgba(255,255,255,.18);
    background: linear-gradient(180deg, rgba(255,255,255,.18), rgba(255,255,255,.07));
    color: var(--glass-text); font: 600 11.5px/1.35 system-ui, -apple-system, sans-serif; letter-spacing: .02em;
    text-align: center; text-shadow: none; vertical-align: 1px; cursor: default; pointer-events: none;
  }
  /* Clickable glass (the mode button, the corner map's buttons): a little lighter on hover, pressed in when clicked */
  .hud-glass-button { cursor: pointer; transition: background .18s ease, border-color .18s ease, transform .12s ease, box-shadow .18s ease; }
  .hud-glass-button:hover { background: linear-gradient(180deg, rgba(255,255,255,.22), rgba(255,255,255,.06)), var(--glass-tint); border-color: rgba(255,255,255,.36); }
  .hud-glass-button:active { transform: scale(.97); background: linear-gradient(180deg, rgba(255,255,255,.08), rgba(255,255,255,.02)), var(--glass-tint); box-shadow: 0 4px 12px rgba(0,0,0,.22), inset 0 1px 3px rgba(0,0,0,.25); }
  .hud-glass-button:focus-visible { outline: 2px solid rgba(255,255,255,.8); outline-offset: 2px; }
`;

let installed = false;
export function installGlass() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  const style = document.createElement('style');
  style.dataset.glass = '';
  style.textContent = CSS;
  document.head.prepend(style); // first, so each panel's own rules can refine it
}
