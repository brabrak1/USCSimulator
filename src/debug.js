// Tools for checking things from the browser console. Loaded only when the
// page address has ?debug; reach them as window.__debug.
import { TOUR_SHOTS } from './tour-shots.js';

export function createDebug(app) {
  return {
    scene: app.scene, camera: app.camera, renderer: app.renderer, walkControls: app.walkControls, character: app.character, tour: app.tour,
    startExploring: app.startExploring, freeze: app.freeze,
    get state() { return app.state; },
    get mode() { return app.mode; },
    get campus() { return app.campus; }, // everything loading.js loaded
    get trees() { return app.campus?.trees; },
    get collision() { return app.campus?.collision; },
    get grass() { return app.campus?.grass; },
    get students() { return app.students; }, // the campus students (src/npc/): __debug.students.info()
    clock: app.clock, dayNight: app.dayNight, surroundings: app.surroundings, // campus time, the light, the corner map and place names
    get talk() { return app.campusStudents; }, // asking students where they are going: __debug.talk.ask(), .conversation, .speech
    interiors: app.interiors, // inside buildings (src/interiors/): __debug.interiors.inside, .promptText, .interact()
    sound: app.sound, // footsteps and motors (src/audio/sound.js): __debug.sound.state
    minigames: app.minigames, // src/minigames/: __debug.minigames.bowling.streak, .band.show
    scooter: app.scooter, summonScooter: app.summonScooter, get exploredFor() { return app.exploredFor; }, // the electric scooter (src/scooter/): __debug.scooter.ride.speed, .ui.panelText
    // Drone mode (src/drone/): __debug.drone.phase, .altitude, .ui.panelText; enterDrone(), landDrone()
    drone: app.drone, enterDrone: app.enterDrone, landDrone: app.landDrone, toggleMode: app.toggleMode,
    // The starting map and the spawn finder: __debug.chooseStart(x, z) is a click at a world point
    startMap: app.startMap, get spawn() { return app.spawn; }, chooseStart: app.chooseStart, deployment: app.deployment, intro: app.intro, pamphlet: app.pamphlet,
    // Touch controls (src/ui/touch-controls.js): __debug.touch.active, .mode; isHeld('forward') reads keys and touch together
    touch: app.touch, isHeld: app.isHeld,
    restartStudents: app.restartStudents, // __debug.restartStudents(250) or ('stress'): a new population of that size
    // Multiplayer (src/multiplayer/): __debug.multiplayer.remotes.info(), .client.status, .store; localState() is what is sent
    get multiplayer() { return app.multiplayer; }, get playingOnline() { return app.playingOnline; }, localState: app.localState,
    buildings: () => app.scene.getObjectByName('buildings').userData.buildings,
    // Walks every tour path and lists any point inside a building or a tree's crown
    checkTour(steps = 60) {
      const collision = app.campus.collision, trees = app.campus.trees?.trees ?? [];
      const heights = new Map(this.buildings().map((b) => [b.id, b.height]));
      const problems = [];
      TOUR_SHOTS.forEach((shot, s) => {
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const [x, y, z] = shot.from.map((v, k) => v + (shot.to[k] - v) * t);
          const hit = collision.buildingAt?.(x, z);
          if (hit && y < (heights.get(hit) ?? 100) + 2) problems.push(`shot ${s + 1} "${shot.place}" at ${Math.round(t * 100)}%: inside ${hit}`);
          for (const tree of trees) {
            if (y < tree.height + 1 && Math.hypot(tree.x - x, tree.z - z) < tree.crownWidth / 2 + 1.5) {
              problems.push(`shot ${s + 1} "${shot.place}" at ${Math.round(t * 100)}%: within 1.5 m of tree ${tree.id} (crown ${tree.crownWidth} m, height ${tree.height} m)`);
              break;
            }
          }
        }
      });
      return problems.length ? [...new Set(problems.map((p) => p.replace(/ at \d+%/, '')))] : ['all tour paths are clear of buildings and trees'];
    },
  };
}
