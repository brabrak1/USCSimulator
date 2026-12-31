import {createColiseumCrowdModel} from './coliseum-crowd-model.js';
import {S} from './landmarks/coliseum-geometry.js';

// Create once. Update with frame delta in seconds and a world-space viewpoint.
// Construct the crowd on first approach; suspend animation outside the stadium area.
export function createColiseumCrowd(scene, lighting, {showDistance = 650, hideDistance = 750} = {}) {
  if (!(showDistance > 0 && hideDistance >= showDistance)) throw new RangeError('Invalid crowd visibility distances');
  let model = null, elapsed = 0, visible = false;
  function update(dt, viewpoint, {paused = false} = {}) {
    const distance = Math.hypot(viewpoint.x - S.center[0], viewpoint.z - S.center[1]);
    visible = distance <= (visible ? hideDistance : showDistance);
    if (!model && visible) model = createColiseumCrowdModel(scene, lighting);
    if (!model) return;
    if (visible && !paused && Number.isFinite(dt)) elapsed += Math.min(Math.max(dt, 0), 0.1);
    model.update(elapsed, visible, viewpoint);
  }
  return {update, get model() { return model; }, get visible() { return visible; }};
}
