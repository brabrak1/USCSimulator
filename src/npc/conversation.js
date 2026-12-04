// Asking a campus student where they are going (walking mode). It keeps the
// rules of one conversation at a time; population.js finds who can be asked
// and agent.js does the stopping and turning. No keyboard and no drawing here:
// the game calls ask() on the key press and draws the prompt and the bubble.
//
//   * One student is offered at a time: the nearest one the player faces,
//     within reach (2.5 m), on the same level, with no wall between.
//   * Asked, they pause (safely: agent.js) and answer with what the
//     simulation has them doing (intent.js). The bubble stays 5 seconds.
//   * Walking more than 4 m away ends it at once; either way the student
//     carries on after 8 seconds at most, so nobody can be held indefinitely.
//   * Asking again while the bubble is up does nothing; asking someone else
//     lets the first one go. After a conversation the same student is not
//     offered again for a few seconds.
import { NPC } from '../config.js';

export function createConversation(settings = NPC.talk) {
  let clock = 0; // real seconds
  let active = null; // { agent, population, text, bubble, bubbleUntil, paused, pauseUntil }
  let target = null;
  const resting = new Map(); // agent id -> real time until which they are not offered again

  function release() {
    if (!active) return;
    if (active.paused) active.agent.stopListening(active.population.time);
    resting.set(active.agent.id, clock + settings.again);
    active = null;
  }

  // One frame. population: the students (or null); player: { x, y, z } while walking, else null;
  // facing: the player's view direction (yaw); enabled: false in map view, menus, help, or while paused
  function update(dt, { population = null, player = null, facing = 0, enabled = true } = {}) {
    clock += dt;
    if (!enabled || !population || !player) { release(); target = null; return view(); }
    if (active) {
      const a = active.agent;
      const gone = active.population !== population || a.state === 'gone' || a.hidden || !TALKING.has(a.state);
      if (gone || Math.hypot(a.body.x - player.x, a.body.z - player.z) > settings.walkAway) release();
      else {
        if (active.paused && clock >= active.pauseUntil) { a.stopListening(population.time); active.paused = false; }
        else if (active.paused) a.listen(player, population.time); // keeps facing the player as they move
        if (active.bubble && clock >= active.bubbleUntil) active.bubble = false;
        if (!active.bubble && !active.paused) release();
      }
    }
    for (const [id, until] of resting) if (clock >= until) resting.delete(id);
    target = population.talkTarget(player, facing, (agent) => !resting.has(agent.id) && !(active && active.agent === agent));
    return view();
  }

  // The player pressed the key. -> true if someone was asked
  function ask() {
    if (!target) return false;
    const population = active?.population ?? lastPopulation;
    if (active && active.agent === target) return false; // already answering: no second bubble, no longer pause
    release(); // someone else was answering: they carry on
    const agent = target;
    const { text, kind } = population.describe(agent);
    agent.listen(lastPlayer, population.time);
    active = { agent, population, text, kind, bubble: true, bubbleUntil: clock + settings.bubble, paused: true, pauseUntil: clock + settings.longest };
    target = null;
    return true;
  }

  let lastPopulation = null, lastPlayer = null;
  function view() {
    return {
      target, // the student a prompt would ask (or null)
      prompt: !!target,
      bubble: active?.bubble ? { agent: active.agent, text: active.text, kind: active.kind } : null,
      talking: active?.agent ?? null,
    };
  }

  return {
    update(dt, options = {}) { lastPopulation = options.population ?? null; lastPlayer = options.player ?? null; return update(dt, options); },
    ask,
    // The answer arrived (online, the server's students answer): shown from now, for the bubble's time
    answer(agent, text, kind) {
      if (!active || active.agent !== agent) return false;
      active.text = text; active.kind = kind; active.bubble = true; active.bubbleUntil = clock + settings.bubble;
      return true;
    },
    // Ends any conversation at once (map view, help, a new population)
    clear() { release(); target = null; },
    get active() { return active; },
    get target() { return target; },
    view,
  };
}

const TALKING = new Set(['walking', 'standing', 'seated', 'blocked', 'resting', 'stumbling', 'rising', 'sitting']); // still out and about
