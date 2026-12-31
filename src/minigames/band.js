// Playing with the band: E by the gap in the front rank, pick a song and a part, march in,
// and play the melody with A S D (and F). The rules are rhythm.js, the tune
// march.js, the figures band-figures.js, the lanes on screen highway.js.
//
// The band itself is a recording made for the game (sfx.js song()) with the
// tune kept soft, for the player's trumpet to lead; if it cannot be had, sfx.js plays the
// notes one by one. The song's time is the audio clock's, so what is seen, heard and judged stay
// together even when frames are slow. The player walks into place like any
// walk (so the shared campus agrees where they are); while playing, the game's
// own keys rest and the camera stands in front of the band.
import * as THREE from 'three';
import { suspendInput } from '../controls/input.js';
import { SONGS, readSong } from './march.js';
import { LEVELS, makeChart, createPerformance } from './rhythm.js';
import { BAND_UNIFORM } from '../character/recipes-uniforms.js';
import { createBandFigures, createInstrument, poseMusician, SLOT, BAND } from './band-figures.js';
import { createHighway } from './highway.js';
import { createMarker } from './marker.js';
import { jointsOf } from './joints.js';
import { bestOf, keepBest } from './store.js';

const NEAR = 4.5; // meters from the ring in front of the gap at which E joins
const COUNT_IN = 4; // beats
const SOON = 0.18; // seconds ahead that sounds are handed to the audio
const MARK = { x: SLOT.x, z: SLOT.z - 2.2 };

export function createBand({ scene, camera, lighting, hud, walkControls, character, ui, sfx }) {
  let sheet = SONGS[0], song = readSong(sheet), backing = null;
  const bestName = (l, s = sheet) => (s === SONGS[0] ? `band-${l.id}` : `band-${s.id}-${l.id}`);
  const figures = createBandFigures({ scene, lighting });
  const marker = createMarker(scene, { radius: 1.1 });
  marker.show(MARK.x, 0, MARK.z);
  let phase = 'idle'; // idle, choosing, marching, playing, bow
  let level = null, chart = [], show = null, start = 0, clock = () => 0, nextBeat = 0, nextNote = 0, clicks = 0, upset = 0, timer = 0, cheered = false, orbit = 0;
  let horn = null, wasFirstPerson = false;
  const eye = new THREE.Vector3(), aim = new THREE.Vector3();
  const highway = createHighway({ root: hud.root, onLane: (lane) => press(lane), onQuit: () => quit() });

  const distance = () => { const p = walkControls.position; return Math.abs(p.y) > 1.5 ? Infinity : Math.hypot(p.x - MARK.x, p.z - MARK.z); };
  const busy = () => phase === 'marching' || phase === 'playing' || phase === 'bow';

  // First the song, then the part
  const close = () => { if (phase !== 'idle' && !busy()) phase = 'idle'; };
  function offer() {
    phase = 'song';
    sfx.load('trumpet');
    ui.card({
      over: 'Trojan band, Hahn Plaza', title: 'We are one trumpet short', line: 'What are we playing?',
      choices: SONGS.map((s, i) => ({ id: s.id, key: i + 1, name: s.title, line: s.about })),
      onChoose: (id) => choose(SONGS.find((s) => s.id === id)), onClose: close,
    });
  }
  function choose(next) {
    if (phase !== 'song') return;
    sheet = next; song = readSong(sheet);
    phase = 'choosing';
    sfx.load(sheet.id);
    ui.card({
      over: sheet.by, title: sheet.title, line: 'Hit each key as its note reaches the ring.',
      choices: LEVELS.map((l, i) => ({ id: l.id, key: i + 1, name: l.name, line: `${l.keys.join(' ')} · best ${Math.round(bestOf(bestName(l)) * 100)}%` })),
      onChoose: (id) => begin(LEVELS.find((l) => l.id === id)), onClose: close,
    });
  }
  function begin(chosen) {
    if (phase !== 'choosing') return;
    level = chosen;
    ui.hideCard();
    if (walkControls.riding) walkControls.dismount();
    wasFirstPerson = walkControls.firstPerson;
    if (wasFirstPerson) walkControls.toggleFirstPerson();
    phase = 'marching'; timer = 0; upset = 0; orbit = 0;
    suspendInput(true);
    sfx.wake();
  }
  function play() {
    phase = 'playing'; timer = 0; nextBeat = nextNote = clicks = 0; cheered = false;
    chart = makeChart(song.melody, level);
    show = createPerformance(chart);
    walkControls.drive({ x: 0, z: 0, speed: 0 });
    character.dress(BAND_UNIFORM); // they had a spare
    const j = jointsOf(character.group);
    horn ??= createInstrument('trumpet');
    lighting?.addShadows(horn);
    j.spine.add(horn);
    // The audio's clock where there is sound, else the page's
    clock = sfx.ready ? () => sfx.now : () => performance.now() / 1000;
    start = clock() + COUNT_IN * song.beat + 0.4;
    backing = sfx.song(sheet.id, start);
    highway.show(level);
  }
  // The song's time as it is heard
  const songTime = () => clock() - start - sfx.lag;

  function press(lane) {
    if (phase !== 'playing' || !show || lane >= level.keys.length) return;
    const t = songTime();
    if (t < -0.2 || t > song.duration) return;
    const { result, note } = show.press(lane, t);
    highway.flash(lane, result);
    if (note) { sfx.trumpet(note.pitch, note.length * 0.95); upset = Math.max(0, upset - 0.12); }
    else { sfx.sour(58 + lane * 3); upset = Math.min(1, upset + 0.3); }
  }

  function leave() {
    phase = 'idle';
    backing?.stop(); backing = null;
    highway.hide();
    horn?.removeFromParent(); character.dress(null);
    walkControls.drive(null);
    suspendInput(false);
    if (wasFirstPerson) walkControls.toggleFirstPerson();
    show = null; upset = 0;
  }
  function quit() { if (busy()) { leave(); ui.banner('Fell out of formation', 'The band played on without you'); } }
  function finish() {
    const accuracy = show.accuracy, { grade, counts, best, score } = show, record = keepBest(bestName(level), accuracy);
    leave();
    ui.card({
      over: `${sheet.title} · ${level.name}`, title: grade.name, line: grade.line, seconds: 12,
      rows: [['Accuracy', `${Math.round(accuracy * 100)}%${record ? ' (your best)' : ''}`], ['Score', score.toLocaleString('en-US')], ['Longest run', `${best} notes`], ['Perfect / good / missed', `${counts.perfect} / ${counts.good} / ${counts.missed}`], ['Stray honks', counts.wrong]],
      foot: 'Press <kbd>E</kbd> by the band to go again',
    });
  }

  function perform(dt) {
    const t = songTime(), ahead = clock() - start + SOON;
    while (clicks < COUNT_IN && (clicks - COUNT_IN) * song.beat <= ahead) { sfx.click(start + (clicks - COUNT_IN) * song.beat); clicks++; }
    // The rest of the band, where there is no recording. (Sounds long past, after a hidden tab, are let go.)
    for (; !backing && nextBeat < song.beats.length && song.beats[nextBeat].t <= ahead; nextBeat++) {
      const b = song.beats[nextBeat], at = start + b.t;
      if (b.t < ahead - 1) continue;
      if (b.strong) sfx.bass(at); else sfx.snare(at, 0.2);
      sfx.snare(at + song.off, 0.08);
      sfx.brass(b.chord[0] - 12, at, song.off * 0.9, 0.13);
      for (const n of b.chord) sfx.brass(n, at + song.off, song.off * 0.35, 0.028);
    }
    for (; !backing && nextNote < song.melody.length && song.melody[nextNote].t <= ahead; nextNote++) {
      const n = song.melody[nextNote];
      const dynamic = sheet.guideDynamics?.findLast(([b]) => b * song.beat <= n.t + 1e-9)?.[1] ?? 1;
      if (n.t >= ahead - 1) sfx.brass(n.pitch, start + n.t, n.length * 0.9, (sheet.guide ?? 0.055) * dynamic);
    }
    const missed = show.pass(t);
    if (missed) { upset = Math.min(1, upset + 0.22 * missed); if (t > 0) highway.say('missed', '#FF8E84'); }
    upset = Math.max(0, upset - dt * 0.12);
    const count = t < -0.05 ? Math.min(COUNT_IN, Math.max(1, Math.ceil(COUNT_IN + t / song.beat + 0.001))) : null;
    highway.draw(dt, t, chart, { combo: show.combo, score: show.score, count: count !== null && t > -COUNT_IN * song.beat ? count : null });
    if (t > song.duration + 0.15 && !cheered) { cheered = true; if (show.accuracy >= 0.5) sfx.crowd(); else sfx.trombone(); phase = 'bow'; timer = 0; }
  }

  return {
    get busy() { return busy(); }, get phase() { return phase; },
    get offering() { return phase === 'idle' && distance() < NEAR; },
    offer, quit, press, choose: (id) => choose(SONGS.find((s) => s.id === id)), begin: (id) => begin(LEVELS.find((l) => l.id === id)),
    contact: (player) => (busy() ? null : figures.contact(player)),
    // A key while choosing or playing -> true if it was the band's
    key(event) {
      if (phase === 'song') { const s = SONGS[Number(event.code.replace('Digit', '')) - 1]; if (s) { choose(s); return true; } return false; }
      if (phase === 'choosing') { const l = LEVELS[Number(event.code.replace('Digit', '')) - 1]; if (l) { begin(l); return true; } return false; }
      if (!busy()) return false;
      if (event.repeat) return true;
      if (event.code === 'KeyX') quit();
      else if (phase === 'playing') { const lane = level.keys.indexOf(event.code.replace('Key', '')); if (lane >= 0) press(lane); }
      return true;
    },
    // Every frame, after the player has been moved
    update(dt) {
      const p = walkControls.position;
      marker.group.visible = phase === 'idle' && distance() < 90;
      marker.update(dt);
      if ((phase === 'song' || phase === 'choosing') && distance() > NEAR + 3) { phase = 'idle'; ui.hideCard(); }
      if (phase === 'marching') {
        timer += dt;
        const dx = SLOT.x - p.x, dz = SLOT.z - p.z, d = Math.hypot(dx, dz);
        if ((d < 0.12 || timer > 6) && (!(sfx.loading(sheet.id) || sfx.loading('trumpet')) || timer > 8)) play(); // (the music may still be on its way)
        else walkControls.drive(d < 0.05 ? { x: 0, z: 0, speed: 0 } : { x: dx / d, z: dz / d, speed: Math.min(3, d * 5) });
      }
      if (phase === 'playing') perform(dt);
      else if (phase === 'bow' && (timer += dt) > 1.6) finish();
      const performing = phase === 'playing' || phase === 'bow', t = performing ? songTime() : 0;
      const beat = phase === 'playing' && t > -COUNT_IN * song.beat ? t / song.beat + COUNT_IN : null;
      figures.update(dt, p, { beat, playing: performing, upset });
      if (performing) {
        character.group.rotation.set(0, SLOT.facing, 0);
        character.group.visible = true;
        poseMusician(character.group, horn, 'trumpet', { raised: 1, beat, sway: upset * 0.06 });
      }
      if (busy()) { // the camera in front of the band, drifting a little from side to side
        orbit += dt;
        const a = Math.sin(orbit * 0.22) * 0.5, reach = 8.2;
        eye.set(SLOT.x + Math.sin(a) * reach, 3.1, SLOT.z - Math.cos(a) * reach);
        const ease = phase === 'marching' ? Math.min(1, timer * 1.2) : 1;
        camera.position.lerp(eye, ease * ease * (3 - 2 * ease));
        aim.set(SLOT.x + (BAND.x - SLOT.x) * 0.5, 0.35, SLOT.z + 1.5); // low, so the band stands above the lanes
        camera.lookAt(aim);
      }
    },
    get show() { return show; }, get chart() { return chart; }, get song() { return song; }, get recorded() { return !!backing; }, songTime, figures, spot: MARK,
  };
}
