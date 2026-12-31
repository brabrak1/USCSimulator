// Facades drawn from photographs: each profiled building gets its own wall
// material and color, trim, window shape, floor height, and window spacing,
// all painted by one shader in real meters (one draw call for every such
// building). The profiles themselves are data in facade-profiles.js; this
// file packs them for the shader and supplies the material.
//
// A wall strip carries, per vertex, the attribute `facade` = (profile row,
// wall bottom, wall top, wall length) and texture coordinates (distance along
// the wall measured from its middle, height above the ground), both meters.
import * as THREE from 'three';
import { patchShader } from './shader-patch.js';
import { FACADES, FACADE_PRESETS } from './facade-profiles.js';

export const MATERIALS = { brick: 0, stucco: 1, concrete: 2, stone: 3, metal: 4, siding: 5, glass: 6, striped: 7, brickwork: 8 };
export const STYLES = { none: 0, sash: 1, arched: 2, ribbon: 3, curtain: 4, paired: 5, slot: 6, square: 7 };
export const GROUND = { same: 0, storefront: 1, arcade: 2, blank: 3, arched: 4, tall: 5 };

// Everything a profile can say, with the value used when it says nothing.
// Colors are hex strings; lengths are meters.
export const FACADE_DEFAULTS = {
  wall: '#B8674A', // brick (or plaster, concrete...) seen in daylight
  material: 'brick',
  trim: '#E2D5BC', // cast stone base, cornice, sills and string courses
  frame: '#E9E2D2', // window frames and bars
  glass: '#4F5F70',
  style: 'sash', // window shape on the upper floors
  floor: 3.8, // floor-to-floor height
  bay: 3.6, // window spacing along the wall
  win: [1.25, 2.0], // window width and height
  sill: 0.95, // window bottom above its floor
  panes: [2, 2], // glazing bars: columns, rows
  base: 0.7, // trim band at the bottom of the wall
  cornice: 0.7, // trim band at the top of the wall
  band: 0, // string course at every floor line (height; 0 = none)
  lintel: 0.18, // trim above each window (0 = none)
  ground: 'same', // ground floor: same, storefront, arcade, blank, arched, tall
  groundHeight: 0, // ground floor height (0 = same as the others)
  groundWin: [0, 0], // ground floor window width and height (0 = derived)
  groundTrim: false, // ground floor faced in the trim color (a stone base storey)
  groundBay: 0, // ground floor window or arch spacing (0 = the same as above)
  recess: 0.5, // how dark the reveal around each window reads (0 to 1)
  stripes: [0.9, 0.3], // striped walls: one brick-and-stone repeat, and the stone course's height
  // Some walls can differ (a front of a different style, an older wing):
  // [{ facing: degrees the wall looks toward, within: degrees either side
  // (default 45), region: [x0, z0, x1, z1] scene meters holding the wall's
  // middle, ...fields that differ }]. Either test may be left out; the first
  // entry that matches wins.
  faces: null,
  // Deep horizontal sunshades: { depth, thick, ledge } drawn in 3D over the
  // window heads of every upper floor on walls that have windows (ledge: also
  // a shelf at each sill). null = none. See addSunshades in walls.js.
  shades: null,
};

const TEXELS = 9;

function resolve(profile) {
  const preset = profile.preset ? FACADE_PRESETS[profile.preset] : null;
  if (profile.preset && !preset) console.warn(`Facade preset "${profile.preset}" is not defined`);
  return { ...FACADE_DEFAULTS, ...(preset ?? {}), ...profile };
}

// The profile row for a building id, or -1 when it has none
const rows = new Map();
const packed = [];
export function facadeRow(id) {
  if (rows.has(id)) return rows.get(id);
  const profile = FACADES[id];
  const row = profile ? packed.push(resolve(profile)) - 1 : -1;
  rows.set(id, row);
  return row;
}
// A profile for something without an entry (a landmark's own walls), by preset or object
export function facadeRowFor(key, profile) {
  if (rows.has(key)) return rows.get(key);
  const row = packed.push(resolve(profile)) - 1;
  rows.set(key, row);
  return row;
}
// The row for one wall of a building: its own front style where the profile
// lists one for the direction the wall faces (compass degrees), else the main row.
// A profile's faces[] entries override it on some walls: those looking toward
// `facing` (compass degrees, within `within`), those whose midpoint lies in
// `region` ([x0, z0, x1, z1], scene metres), or both. The first match wins.
export function facadeRowFacing(id, row, facing, mx = 0, mz = 0) {
  const profile = packed[row];
  if (!profile?.faces) return row;
  const k = profile.faces.findIndex((f) =>
    (f.facing === undefined || Math.abs(((facing - f.facing + 540) % 360) - 180) <= (f.within ?? 45)) &&
    (!f.region || (mx >= f.region[0] && mx <= f.region[2] && mz >= f.region[1] && mz <= f.region[3])));
  if (k < 0) return row;
  const { facing: _f, within: _w, region: _r, ...changes } = profile.faces[k];
  return facadeRowFor(`${id}#${k}`, { ...profile, ...changes, faces: null });
}
// The resolved profile behind a row (for 3D details drawn outside the shader)
export function facadeProfileAt(row) {
  return packed[row] ?? null;
}
export function facadeOf(id) {
  const row = facadeRow(id);
  return row < 0 ? null : packed[row];
}

function texture() {
  const height = Math.max(packed.length, 1);
  const data = new Float32Array(TEXELS * height * 4);
  const c = new THREE.Color();
  const rgb = (hex) => { c.set(hex); return [c.r, c.g, c.b]; }; // set() already gives linear values
  packed.forEach((p, row) => {
    const at = (k, values) => data.set(values, (row * TEXELS + k) * 4);
    at(0, [...rgb(p.wall), MATERIALS[p.material] ?? 0]);
    at(1, [...rgb(p.trim), p.base]);
    at(2, [...rgb(p.frame), p.cornice]);
    at(3, [...rgb(p.glass), STYLES[p.style] ?? 1]);
    at(4, [p.floor, p.bay, p.win[0], p.win[1]]);
    at(5, [p.sill, p.groundHeight, GROUND[p.ground] ?? 0, p.panes[0] * 10 + p.panes[1]]);
    at(6, [p.band, p.lintel, p.recess, p.groundTrim ? 1 : 0]);
    at(7, [p.groundWin[0], p.groundWin[1], p.stripes[0], p.stripes[1]]);
    at(8, [p.groundBay, 0, 0, 0]);
  });
  const t = new THREE.DataTexture(data, TEXELS, height, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  return t;
}

const GLSL = /* glsl */ `
uniform sampler2D facadeProfiles;
varying vec4 vFacade;
varying vec2 vWallUv;
float fHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float fNoise( vec2 p ) {
  vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( fHash( i ), fHash( i + vec2( 1, 0 ) ), f.x ), mix( fHash( i + vec2( 0, 1 ) ), fHash( i + vec2( 1, 1 ) ), f.x ), f.y );
}
vec4 fP( int k ) { return texelFetch( facadeProfiles, ivec2( k, int( vFacade.x + 0.5 ) ), 0 ); }
// 1 inside [lo, hi] (per axis), softened by w
float fBox( vec2 p, vec2 lo, vec2 hi, vec2 w ) {
  vec2 a = smoothstep( lo - w, lo + w, p ) * ( 1.0 - smoothstep( hi - w, hi + w, p ) );
  return a.x * a.y;
}
// A window shape: rectangle, optionally with a round top. p is relative to the window's bottom middle.
float fShape( vec2 p, float W, float H, bool arch, vec2 w ) {
  if ( ! arch ) return fBox( p, vec2( -W * 0.5, 0.0 ), vec2( W * 0.5, H ), w );
  float r = W * 0.5, spring = H - r;
  float rect = fBox( p, vec2( -r, 0.0 ), vec2( r, spring ), w );
  float d = length( p - vec2( 0.0, spring ) );
  float dome = ( 1.0 - smoothstep( r - w.x, r + w.x, d ) ) * step( spring, p.y );
  return max( rect, dome );
}
// The wall material's own pattern
vec3 fMaterial( float mat, vec3 wall, vec2 q, vec2 fw ) {
  float far = smoothstep( 0.015, 0.05, max( fw.x, fw.y ) ); // mortar and joints fade out with distance
  float grain = fNoise( q * 1.7 ) * 0.06 + fNoise( q * 0.23 ) * 0.07;
  if ( mat > 7.5 ) { // speckled brickwork: bolder courses, pale mortar, light and dark bricks
    float bh = 0.15, bl = 0.44;
    float dim = smoothstep( 0.03, 0.14, max( fw.x, fw.y ) );
    float row = floor( q.y / bh );
    float bx = q.x / bl + mod( row, 2.0 ) * 0.5;
    float id = fHash( vec2( floor( bx ), row ) );
    vec3 c = wall * ( 0.72 + id * 0.5 ) * ( 0.97 + grain );
    float mx = abs( fract( bx ) - 0.5 ) * bl, my = abs( fract( q.y / bh ) - 0.5 ) * bh;
    float mortar = max( smoothstep( bl * 0.5 - 0.014 - fw.x, bl * 0.5 - 0.014 + fw.x, mx ), smoothstep( bh * 0.5 - 0.013 - fw.y, bh * 0.5 - 0.013 + fw.y, my ) );
    vec3 m = mix( wall, vec3( 0.66, 0.6, 0.53 ), 0.6 );
    return mix( mix( c, m, mortar * 0.85 ), mix( wall, m, 0.2 ) * ( 0.95 + grain ), dim );
  }
  if ( mat < 0.5 || mat > 6.5 ) { // brick, running bond (striped walls add stone courses later)
    float bh = 0.105, bl = 0.31;
    float row = floor( q.y / bh );
    float bx = q.x / bl + mod( row, 2.0 ) * 0.5;
    float id = fHash( vec2( floor( bx ), row ) );
    vec3 c = wall * ( 0.88 + id * 0.22 ) * ( 0.97 + grain );
    float mx = abs( fract( bx ) - 0.5 ) * bl, my = abs( fract( q.y / bh ) - 0.5 ) * bh;
    float mortar = max( smoothstep( bl * 0.5 - 0.016 - fw.x, bl * 0.5 - 0.016 + fw.x, mx ), smoothstep( bh * 0.5 - 0.014 - fw.y, bh * 0.5 - 0.014 + fw.y, my ) );
    vec3 m = mix( wall, vec3( 0.62, 0.58, 0.52 ), 0.55 );
    return mix( mix( c, m, mortar ), mix( wall, m, 0.16 ), far );
  }
  if ( mat < 1.5 ) return wall * ( 0.95 + grain * 0.8 ); // plaster
  if ( mat < 2.5 ) { // concrete: board panels with faint joints
    float j = smoothstep( 0.72 - fw.x, 0.74, abs( fract( q.x / 1.5 ) - 0.5 ) * 1.5 );
    return wall * ( 0.93 + grain ) * ( 1.0 - 0.1 * j * ( 1.0 - far ) );
  }
  if ( mat < 3.5 ) { // dressed stone blocks
    float bh = 0.6, bl = 1.2;
    float row = floor( q.y / bh );
    float bx = q.x / bl + mod( row, 2.0 ) * 0.5;
    float id = fHash( vec2( floor( bx ), row ) );
    vec3 c = wall * ( 0.94 + id * 0.1 ) * ( 0.98 + grain * 0.6 );
    float mx = abs( fract( bx ) - 0.5 ) * bl, my = abs( fract( q.y / bh ) - 0.5 ) * bh;
    float joint = max( smoothstep( bl * 0.5 - 0.012 - fw.x, bl * 0.5 - 0.012 + fw.x, mx ), smoothstep( bh * 0.5 - 0.012 - fw.y, bh * 0.5 - 0.012 + fw.y, my ) );
    return mix( mix( c, c * 0.8, joint ), c * 0.96, far );
  }
  if ( mat < 4.5 ) { // metal panel with vertical ribs
    float rib = smoothstep( 0.4, 0.5, abs( fract( q.x / 0.3 ) - 0.5 ) );
    return wall * ( 0.96 + grain * 0.4 ) * mix( 1.0 - rib * 0.12, 0.94, far );
  }
  if ( mat < 5.5 ) { // lap siding
    float lap = fract( q.y / 0.2 );
    return wall * mix( 0.9 + 0.12 * lap, 0.96, far ) * ( 0.98 + grain * 0.4 );
  }
  return wall; // glass walls: the window pattern does the work
}
// The color of a facade fragment; isGlass is set for window glass
vec3 facadeWindow = vec3( 0.0 ); // which window this is: bay, floor, wall
vec3 facadeColor( out float isGlass ) {
  isGlass = 0.0;
  vec4 p0 = fP( 0 ), p1 = fP( 1 ), p2 = fP( 2 ), p3 = fP( 3 ), p4 = fP( 4 ), p5 = fP( 5 ), p6 = fP( 6 ), p7 = fP( 7 );
  vec3 wall = p0.rgb, trim = p1.rgb, frame = p2.rgb, glass = p3.rgb;
  float mat = p0.a, baseH = p1.a, corH = p2.a, style = p3.a;
  float floorH = p4.x, bay = p4.y, W = p4.z, H = p4.w;
  float sill = p5.x, groundH = p5.y > 0.0 ? p5.y : floorH, gStyle = p5.z;
  float cols = floor( p5.w / 10.0 ), rowsN = mod( p5.w, 10.0 );
  float band = p6.x, lintel = p6.y, recess = p6.z;
  bool groundTrim = p6.w > 0.5;
  float bottom = vFacade.y, top = vFacade.z, len = vFacade.w;
  vec2 q = vWallUv;
  vec2 fw = max( fwidth( q ), vec2( 0.002 ) );
  vec2 aw = fw * 0.75;
  float y = q.y - bottom;
  float corBot = top - bottom - corH;
  vec3 base = fMaterial( mat, wall, q, fw );
  if ( groundTrim && y < groundH ) base = fMaterial( 3.0, trim, q, fw );
  if ( mat > 6.5 && mat < 7.5 ) { // courses of stone between bands of brick
    float sp = fP( 7 ).z, sh = fP( 7 ).w;
    float st = 1.0 - smoothstep( sh - aw.y, sh + aw.y, mod( y, sp ) );
    base = mix( base, fMaterial( 3.0, trim, q, fw ), st );
  }
  vec3 col = base;
  // which floor, and where in it
  bool ground = y < groundH;
  float fy = ground ? y : mod( y - groundH, floorH );
  float floorTop = ground ? groundH : groundH + ( floor( ( y - groundH ) / floorH ) + 1.0 ) * floorH;
  // which bay (the ground floor may have its own spacing)
  if ( ground && fP( 8 ).x > 0.0 ) bay = fP( 8 ).x;
  float n = floor( len / bay );
  float uu = q.x + n * bay * 0.5;
  float bi = floor( uu / bay );
  float bx = ( fract( uu / bay ) - 0.5 ) * bay;
  bool inBay = n >= 1.0 && bi >= 0.0 && bi < n;
  float s = ground ? gStyle : 0.0;
  float useStyle = style;
  float ww = W, wh = H, ws = sill;
  bool arch = false;
  float open = 0.0; // 1 = a dark open arch (arcade), not glass
  if ( ground && s > 0.5 ) {
    if ( s < 1.5 ) { useStyle = 4.0; ww = p7.x > 0.0 ? p7.x : bay - 0.45; ws = 0.35; wh = p7.y > 0.0 ? p7.y : groundH - 0.95; }
    else if ( s < 2.5 ) { useStyle = 2.0; ww = p7.x > 0.0 ? p7.x : bay * 0.66; ws = 0.0; wh = p7.y > 0.0 ? p7.y : groundH - 0.7; open = 1.0; }
    else if ( s < 3.5 ) { useStyle = 0.0; }
    else if ( s < 4.5 ) { useStyle = 2.0; ww = p7.x > 0.0 ? p7.x : W; wh = p7.y > 0.0 ? p7.y : groundH - sill - 0.8; }
    else { useStyle = 1.0; ww = p7.x > 0.0 ? p7.x : W; wh = p7.y > 0.0 ? p7.y : groundH - sill - 0.6; }
  }
  if ( ground && s > 0.5 && s < 2.5 || ground && s > 3.5 ) { // ground openings start above the base course and stay in their storey
    ws = max( ws, baseH );
    wh = min( wh, groundH - ws - 0.25 );
  }
  float winBottom = floorTop - ( ground ? groundH : floorH ) + ws;
  bool fits = winBottom + wh <= corBot + 0.05 && winBottom >= baseH - 0.05;
  if ( useStyle > 0.5 && inBay && fits ) {
    vec2 wp = vec2( bx, fy - ws );
    float m = 0.0, frameM = 0.0;
    float fr = 0.07;
    if ( useStyle > 2.5 && useStyle < 3.5 ) { ww = bay + 0.02; } // ribbon: one continuous band
    if ( useStyle > 3.5 && useStyle < 4.5 && ! ground ) { ww = bay + 0.02; } // curtain wall
    arch = useStyle > 1.5 && useStyle < 2.5;
    if ( useStyle > 4.5 && useStyle < 5.5 ) { // paired: two narrow windows per bay
      float halfW = ww * 0.5 - 0.08;
      vec2 a = vec2( abs( wp.x ) - ww * 0.25 - 0.04, wp.y );
      m = fShape( a, halfW, wh, false, aw );
      frameM = fShape( a, halfW + fr * 2.0, wh + fr * 2.0, false, aw );
    } else {
      m = fShape( wp, ww - fr * 2.0, wh - fr, arch, aw );
      frameM = fShape( wp + vec2( 0.0, fr ), ww, wh + fr, arch, aw );
    }
    // trim: sill ledge and lintel / arch voussoirs
    if ( open < 0.5 && useStyle < 2.5 || useStyle > 4.5 && useStyle < 5.5 || useStyle > 6.5 ) {
      float sillM = fBox( wp, vec2( -ww * 0.5 - 0.1, -0.12 ), vec2( ww * 0.5 + 0.1, 0.0 ), aw );
      col = mix( col, trim, sillM );
      if ( lintel > 0.0 ) {
        float lin = arch ? fShape( wp + vec2( 0.0, 0.0 ), ww + 0.36, wh + 0.2, true, aw ) * ( 1.0 - frameM ) * step( wh - ww * 0.5, wp.y )
                         : fBox( wp, vec2( -ww * 0.5 - 0.1, wh ), vec2( ww * 0.5 + 0.1, wh + lintel ), aw );
        col = mix( col, trim, lin );
      }
    }
    // the reveal: a shadowed rim just outside the frame
    float rim = fShape( wp + vec2( 0.0, 0.06 ), ww + 0.12, wh + 0.12, arch, aw ) * ( 1.0 - frameM );
    col = mix( col, col * ( 1.0 - 0.35 * recess ), rim );
    col = mix( col, open > 0.5 ? col * 0.5 : frame, frameM );
    // glass with bars, darker toward the top as the reveal shades it
    float t = clamp( wp.y / max( wh, 0.1 ), 0.0, 1.0 );
    vec3 g = glass * ( 0.78 + 0.4 * t ) + vec3( 0.03, 0.04, 0.05 ) * fNoise( q * 0.4 + bi );
    g *= 1.0 - recess * 0.45 * smoothstep( wh - 0.35, wh, wp.y );
    if ( open > 0.5 ) { g = vec3( 0.05, 0.045, 0.04 ); }
    else {
      float cw = useStyle > 2.5 && useStyle < 4.5 ? 1.2 : ww / max( cols, 1.0 );
      float rh = useStyle > 3.5 && useStyle < 4.5 && ! ground ? wh : wh / max( rowsN, 1.0 );
      float barX = abs( fract( ( wp.x + ww * 0.5 ) / cw ) - 0.5 ) * cw;
      float barY = abs( fract( wp.y / rh ) - 0.5 ) * rh;
      float bars = max( 1.0 - smoothstep( 0.025, 0.025 + aw.x * 2.0, cw * 0.5 - barX ), 1.0 - smoothstep( 0.025, 0.025 + aw.y * 2.0, rh * 0.5 - barY ) );
      bars *= 1.0 - smoothstep( 0.03, 0.09, max( fw.x, fw.y ) );
      g = mix( g, frame * 0.9, bars );
    }
    col = mix( col, g, m );
    isGlass = m * ( 1.0 - open );
    facadeWindow = vec3( bi, ground ? 0.0 : 1.0 + floor( ( y - groundH ) / floorH ), floor( len * 7.0 ) );
  }
  // string courses at the floor lines
  if ( band > 0.0 && y > groundH - 0.01 && y < corBot ) {
    float bl = mod( y - groundH, floorH );
    col = mix( col, trim, 1.0 - smoothstep( band, band + aw.y * 2.0, bl ) );
  }
  // base and cornice bands
  col = mix( col, fMaterial( 3.0, trim, q, fw ), 1.0 - smoothstep( baseH - aw.y, baseH + aw.y, y ) );
  col = mix( col, trim * 0.97, smoothstep( corBot - aw.y, corBot + aw.y, y ) );
  // far away: windows blend into an even tone instead of shimmering
  return col;
}
`;

// The material for every profiled facade. Call after lighting.addShadows has
// prepared it (the shadow system replaces earlier shader changes).
export function createFacadeMaterial() {
  return new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88 });
}

export function finishFacadeMaterial(material) {
  const profiles = texture();
  patchShader(material, 'facades-v2', (shader) => {
    shader.uniforms.facadeProfiles = { value: profiles };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 facade;\nvarying vec4 vFacade;\nvarying vec2 vWallUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFacade = facade;\nvWallUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL}`)
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat facadeGlass;\ndiffuseColor.rgb *= facadeColor( facadeGlass );')
      // After dark about half the windows are lit, each its own warm white (uWindowsLit: lighting.js)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float windowOdds = fract( sin( dot( facadeWindow, vec3( 127.1, 311.7, 74.7 ) ) ) * 43758.5453 ), windowTone = fract( windowOdds * 57.31 );
        totalEmissiveRadiance += facadeGlass * uWindowsLit * step( 0.52, windowOdds ) * mix( vec3( 1.0, 0.42, 0.1 ), vec3( 1.0, 0.62, 0.26 ), windowTone ) * ( 0.45 + 0.75 * windowTone );`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, 0.32, facadeGlass );');
  });
}
