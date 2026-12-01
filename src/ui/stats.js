// Development readout (frames per second, draw calls, triangles) in the
// top-left corner. Only created when the page address has ?stats.
export function createStats(renderer) {
  const readout = document.createElement('div');
  readout.style.cssText =
    'position:fixed;top:8px;left:8px;z-index:30;padding:4px 8px;background:rgba(0,0,0,.6);color:#fff;font:12px monospace;border-radius:4px';
  document.body.appendChild(readout);
  let frames = 0;
  let last = performance.now();
  return {
    // Call once per drawn frame
    frame() {
      frames++;
      const now = performance.now();
      if (now - last < 1000) return;
      const fps = Math.round((frames * 1000) / (now - last));
      const { calls, triangles } = renderer.info.render;
      readout.textContent = `${fps} fps | ${calls} draw calls | ${triangles.toLocaleString()} triangles`;
      window.__stats = { fps, calls, triangles };
      frames = 0;
      last = now;
    },
  };
}
