// Putting the player down at the spot chosen on the starting map. One
// deployment at a time, and its steps always in this order:
//   place    the player, camera, grass, trees and students at the spot,
//            while the starting map still covers the screen
//   settle   frames drawn there behind the cover (await: the world is ready)
//   reveal   the starting map fades away onto the world
//   begin    controls, HUD, clock, and the scooter's 45-second message
// The opening screen is not part of it: main.js removes it as soon as the
// starting map has covered the screen (see ui/intro.js, cover and dismiss).
// A second click while one is under way is ignored; a step that fails hands
// the starting map back so another spot can be chosen. No page code here:
// scripts/check-deploy.mjs runs it with stand-ins.
export function createDeployment({ place, settle, reveal, begin, fail = () => {} }) {
  let running = null, done = false, count = 0;

  // -> a promise of true (the player is exploring) or false (ignored, or failed and handed back)
  function deploy(spot) {
    if (done || running || !spot?.ok) return Promise.resolve(false);
    let finish;
    running = new Promise((resolve) => (finish = resolve)); // set before any step runs, so even a step that fails at once clears it
    (async () => {
      try {
        await place(spot);
        await settle(spot);
        await reveal(spot);
        begin(spot);
        done = true;
        count++;
        return true;
      } catch (error) {
        fail(error, spot);
        return false;
      }
    })().then((result) => { running = null; finish(result); });
    return running;
  }

  return {
    deploy,
    get busy() { return running !== null; },
    get done() { return done; },
    get count() { return count; }, // deployments completed (never more than one)
  };
}
