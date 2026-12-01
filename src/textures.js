// Generic tiling textures, painted in code (no image files to download, no
// licenses to track). Each texture covers a known size in real meters.
import * as THREE from 'three';
import { COLORS, TILE } from './config.js';

// Repeatable "random" numbers, so the textures look the same on every load
function makeRandom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A color nudged lighter or darker by up to `amount` (0 to 1)
function vary(hex, amount, random) {
  const color = new THREE.Color(hex).multiplyScalar(1 + (random() * 2 - 1) * amount);
  return color.getStyle(); // back to a normal CSS color for the canvas
}

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

// Scatters small dots for a slightly rough, natural look
function speckle(ctx, width, height, colors, count, random, size = 2) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[Math.floor(random() * colors.length)];
    ctx.globalAlpha = 0.15 + random() * 0.35;
    ctx.fillRect(random() * width, random() * height, 1 + random() * size, 1 + random() * size);
  }
  ctx.globalAlpha = 1;
}

function drawBricks(ctx, width, height, random) {
  const columns = Math.round(TILE.wall.width / TILE.brickLength);
  const rows = Math.round(TILE.wall.height / TILE.brickHeight);
  const brickW = width / columns;
  const brickH = height / rows;
  ctx.fillStyle = COLORS.mortar;
  ctx.fillRect(0, 0, width, height);
  for (let row = 0; row < rows; row++) {
    const shift = row % 2 ? brickW / 2 : 0; // every other row is offset by half a brick
    for (let column = -1; column < columns; column++) {
      ctx.fillStyle = vary(COLORS.brick, 0.12, random);
      ctx.fillRect(column * brickW + shift + 1, row * brickH + 1, brickW - 2, brickH - 2);
    }
  }
}

// One window with a stone frame, centered in the tile. Measurements in meters.
function drawWindow(ctx, width, height) {
  const px = width / TILE.wall.width; // pixels per meter
  const w = TILE.window;
  const left = ((TILE.wall.width - w.width) / 2) * px;
  const top = height - (w.sill + w.height) * px; // canvas y runs downward
  const frame = 0.12 * px;
  ctx.fillStyle = COLORS.stone;
  ctx.fillRect(left - frame, top - frame, w.width * px + frame * 2, w.height * px + frame * 2.5);
  const glass = ctx.createLinearGradient(0, top, 0, top + w.height * px);
  glass.addColorStop(0, '#55667A');
  glass.addColorStop(1, '#2F3A48');
  ctx.fillStyle = glass;
  ctx.fillRect(left, top, w.width * px, w.height * px);
  // Dividers between the panes
  ctx.fillStyle = COLORS.stone;
  ctx.fillRect(left + (w.width * px) / 2 - 2, top, 4, w.height * px);
  ctx.fillRect(left, top + w.height * px * 0.4 - 2, w.width * px, 4);
}

function brickTexture(withWindow) {
  const { canvas, ctx } = makeCanvas(512, 448);
  drawBricks(ctx, 512, 448, makeRandom(7));
  if (withWindow) drawWindow(ctx, 512, 448);
  return canvas;
}

function stoneTexture() {
  const { canvas, ctx } = makeCanvas(256, 128);
  const random = makeRandom(11);
  ctx.fillStyle = '#CFC3AB'; // joint color
  ctx.fillRect(0, 0, 256, 128);
  for (let row = 0; row < 2; row++) {
    for (let column = -1; column < 2; column++) {
      ctx.fillStyle = vary(COLORS.stone, 0.05, random);
      ctx.fillRect(column * 128 + (row ? 64 : 0) + 1, row * 64 + 1, 126, 62);
    }
  }
  speckle(ctx, 256, 128, ['#D8CBB2', '#F2E8D4'], 500, random);
  return canvas;
}

function concreteWallTexture() {
  const { canvas, ctx } = makeCanvas(256, 224);
  const random = makeRandom(13);
  ctx.fillStyle = COLORS.concreteWall;
  ctx.fillRect(0, 0, 256, 224);
  speckle(ctx, 256, 224, ['#BDB6A8', '#DDD7CB'], 1500, random);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; // panel joints
  ctx.fillRect(0, 0, 256, 2);
  ctx.fillRect(0, 0, 2, 224);
  return canvas;
}

function roofTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  const random = makeRandom(17);
  const rows = 6;
  const rowH = 256 / rows;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < 8; column++) {
      ctx.fillStyle = vary(COLORS.roof, 0.08, random);
      ctx.fillRect(column * 32, row * rowH, 32, rowH);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; // shadow under each row of tiles
    ctx.fillRect(0, row * rowH, 256, 3);
  }
  return canvas;
}

function groundTexture(base, speckles, count, seed, joints = 0) {
  const { canvas, ctx } = makeCanvas(256, 256);
  const random = makeRandom(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  speckle(ctx, 256, 256, speckles, count, random);
  if (joints) {
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    for (let i = 0; i < joints; i++) {
      ctx.fillRect((i * 256) / joints, 0, 1.5, 256);
      ctx.fillRect(0, (i * 256) / joints, 256, 1.5);
    }
  }
  return canvas;
}

// Mown grass seen from above: thousands of short strokes in slightly
// different greens. relief = true paints the same strokes in gray, as heights.
function grassTexture(relief) {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);
  const random = makeRandom(19);
  ctx.fillStyle = relief ? '#707070' : COLORS.grass;
  ctx.fillRect(0, 0, size, size);
  const greens = ['#568C45', '#72A85C', '#5E9449', '#699F52', '#5A9047', '#78AC60'];
  ctx.lineCap = 'round';
  for (let i = 0; i < 16000; i++) {
    const x = random() * size, y = random() * size;
    const angle = -Math.PI / 2 + (random() - 0.5) * 1.4; // mostly one way, like mown blades
    const length = 3 + random() * 6;
    const shade = random();
    ctx.strokeStyle = relief ? `rgb(${[0, 0, 0].map(() => Math.round(70 + shade * 150)).join(',')})` : greens[Math.floor(shade * greens.length)];
    ctx.globalAlpha = relief ? 0.5 : 0.28 + random() * 0.3;
    ctx.lineWidth = 1 + random() * 1.4;
    // Drawn again shifted by a whole tile wherever a stroke crosses an edge, so the tile repeats seamlessly
    for (const ox of [0, size, -size]) for (const oy of [0, size, -size]) {
      if (x + ox < -12 || x + ox > size + 12 || y + oy < -12 || y + oy > size + 12) continue;
      ctx.beginPath();
      ctx.moveTo(x + ox, y + oy);
      ctx.lineTo(x + ox + Math.cos(angle) * length, y + oy + Math.sin(angle) * length);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  return canvas;
}

// The USC Village plaza: a field of red brick with pale concrete bands
// dividing it into large squares. One tile is one square.
function villagePavingTexture() {
  // Squares of pale pavers divided by bands of red brick, with brick
  // diagonals crossing each square (as in the plaza photographs)
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);
  const random = makeRandom(41);
  ctx.fillStyle = '#D3C3A8';
  ctx.fillRect(0, 0, size, size);
  const cells = 16, w = size / cells;
  for (let row = 0; row < cells; row++) {
    for (let column = 0; column < cells; column++) {
      ctx.fillStyle = vary('#D8C9AF', 0.06, random);
      ctx.fillRect(column * w + 0.5, row * w + 0.5, w - 1, w - 1);
    }
  }
  ctx.strokeStyle = '#A4523F';
  ctx.lineWidth = 22;
  for (const [x0, y0, x1, y1] of [[0, 0, size, size], [0, size, size, 0]]) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.fillStyle = '#9A4B3A'; // the bands along the grid: half on each edge, so tiles join up
  ctx.fillRect(0, 0, size, 17); ctx.fillRect(0, size - 17, size, 17);
  ctx.fillRect(0, 0, 17, size); ctx.fillRect(size - 17, 0, 17, size);
  speckle(ctx, size, size, ['#C9BEA8', '#B9A78C'], 1500, random);
  return canvas;
}

// size: how many meters one copy of the texture covers, across and up
function finish(canvas, size, renderer, color = true) {
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / size.width, 1 / size.height); // texture coordinates are in meters
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); // stays sharp at shallow angles
  return texture;
}

const VILLAGE_GRID_TURN = 0.506; // the Village plaza's squares follow its buildings, 29 degrees off the map's axes
const rotated = (texture, angle) => { texture.rotation = angle; return texture; };

export function createTextures(renderer) {
  const make = (canvas, size, color) => finish(canvas, size, renderer, color);
  return {
    brickWindows: make(brickTexture(true), TILE.wall),
    brick: make(brickTexture(false), TILE.wall),
    stone: make(stoneTexture(), TILE.stone),
    concreteWall: make(concreteWallTexture(), TILE.wall),
    roof: make(roofTexture(), TILE.roof),
    // Grass: short blade strokes in several greens over a 6 m tile (large
    // enough that the repeat is hard to spot), with a matching relief texture
    grass: make(grassTexture(false), TILE.grass),
    grassBump: make(grassTexture(true), TILE.grass, false),
    asphalt: make(groundTexture(COLORS.asphalt, ['#3F3F43', '#58585C', '#636367'], 4000, 23), TILE.ground),
    paving: make(groundTexture(COLORS.paving, ['#CFC5B5', '#E2DACD'], 2500, 29, 4), TILE.ground),
    // Neutral leafy speckle; planting beds multiply their own color into it
    planting: make(groundTexture('#F1F1F1', ['#C9C9C9', '#FFFFFF', '#B4B4B4', '#DDDDDD'], 9000, 37), TILE.ground),
    villagePaving: rotated(make(villagePavingTexture(), TILE.villagePaving), VILLAGE_GRID_TURN),
    baseGround: make(groundTexture(COLORS.baseGround, ['#AFA899', '#C4BDB0'], 2500, 31, 2), TILE.ground),
  };
}
