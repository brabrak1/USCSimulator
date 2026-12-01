// Checks the student appearance catalog and generator, without a browser.
// Run with: node scripts/check-appearance.mjs   (part of npm run check)
import { CATALOG, CATALOG_VERSION, SCHEMA_VERSION, SLOTS, find } from '../src/character/catalog.js';
import { generateAppearance, generateGroup, validateAppearance, resolveAppearance, exportAppearance, importAppearance } from '../src/character/appearance.js';

let failed = 0, count = 0;
function check(name, ok, detail = '') { count++; if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); } }

// The shape recipes need a drawing canvas only for lettering; a stand-in is enough here
const anything = () => new Proxy(function () {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : anything()), apply: () => anything(), set: () => true });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => anything() }) };
const THREE = await import('three');
const { HAIR } = await import('../src/character/recipes-hair.js');
const { TOPS, BOTTOMS, SHOES } = await import('../src/character/recipes-clothes.js');
const { BACKPACKS, ACCESSORIES } = await import('../src/character/recipes-extras.js');
const { buildModel, DEFAULT_LOOK } = await import('../src/character/model.js');
const { BODY, sharedCounts } = await import('../src/character/parts.js');
const { createStudent } = await import('../src/character/student.js');

// ---------- the catalog ----------
check('every slot has entries with unique ids', SLOTS.every((slot) => CATALOG[slot]?.length && new Set(CATALOG[slot].map((e) => e.id)).size === CATALOG[slot].length));
const recipes = { hairstyle: HAIR, top: TOPS, bottom: BOTTOMS, shoes: SHOES, backpack: BACKPACKS, accessory: ACCESSORIES };
for (const [slot, table] of Object.entries(recipes)) {
  for (const entry of CATALOG[slot]) if (entry.recipe) check(`${slot} "${entry.id}" names a recipe that exists`, !!table[entry.recipe], entry.recipe);
  check(`every ${slot} recipe is in the catalog`, Object.keys(table).every((name) => CATALOG[slot].some((e) => e.recipe === name)));
}
for (const [item, colors] of [['top', 'topColors'], ['bottom', 'bottomColors']]) {
  check(`every ${item} has color sets that fit it`, CATALOG[item].every((e) => CATALOG[colors].some((c) => e.colors.includes(c.group))));
  check(`every ${colors} set fits some ${item}`, CATALOG[colors].every((c) => CATALOG[item].some((e) => e.colors.includes(c.group))));
}
check('"cannot be worn with" lists name real options', SLOTS.every((slot) => CATALOG[slot].every((e) => Object.entries(e.notWith ?? {}).every(([other, ids]) => ids.every((id) => find(other, id))))));
// Lettering must stand out from its garment (contrast ratio as used for text legibility)
const luminance = (hex) => { const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
for (const c of CATALOG.topColors.filter((c) => c.lettering)) check(`lettering stands out on ${c.id}`, contrast(c.main, c.lettering) >= 3, contrast(c.main, c.lettering).toFixed(2));
check('USC merchandise comes in cardinal, gold, white, black, and gray', ['red', 'gold', 'white', 'black', 'gray'].every((f) => CATALOG.topColors.some((c) => c.group === 'merch' && c.family === f)));
check('plain clothes carry no lettering', CATALOG.topColors.filter((c) => c.group !== 'merch').every((c) => !c.lettering));
check('presentation only sets body proportions', CATALOG.presentation.every((p) => Object.keys(p).sort().join() === 'hips,id,shoulders,weight'));

// ---------- generation ----------
const a = generateAppearance('alpha'), again = generateAppearance('alpha');
check('the same seed gives the same record', JSON.stringify(a) === JSON.stringify(again));
check('different seeds differ', JSON.stringify(a.options) !== JSON.stringify(generateAppearance('beta').options));
check('a record carries id, seed, and versions', a.id === 'student-alpha' && a.seed === 'alpha' && a.schema === SCHEMA_VERSION && a.catalog === CATALOG_VERSION);
const small = generateGroup('campus', 5), large = generateGroup('campus', 50);
check('a student does not depend on how many others are made', small.every((r, i) => JSON.stringify(r) === JSON.stringify(large[i])));
generateAppearance('noise-1'); generateAppearance('noise-2');
check('nor on what was made before', JSON.stringify(generateAppearance('alpha')) === JSON.stringify(a));
const many = generateGroup('survey', 400);
check('every generated record is valid', many.every((r) => validateAppearance(r).length === 0), many.map(validateAppearance).find((p) => p.length)?.join('; '));
check('no generated cap sits on big hair, no boots with shorts', many.every((r) => !(r.options.accessory.startsWith('cap') && ['curly-volume', 'top-bun', 'medium-wavy'].includes(r.options.hairstyle)) && !(r.options.shoes === 'boot' && r.options.bottom === 'shorts')));
check('no outfit is one color family top and bottom (black and gray excepted)', many.every((r) => { const t = find('topColors', r.options.topColors).family, b = find('bottomColors', r.options.bottomColors).family; return t !== b || ['black', 'gray'].includes(t); }));

// ---------- variety (a fixed sample of 20; not every student need be unique) ----------
const twenty = generateGroup('usc-2026', 20), distinct = (slot, list = twenty) => new Set(list.map((r) => r.options[slot])).size;
check('twenty students: at least 5 hairstyles, 5 skin tones, 4 hair colors', distinct('hairstyle') >= 5 && distinct('skin') >= 5 && distinct('hairColor') >= 4, `${distinct('hairstyle')}/${distinct('skin')}/${distinct('hairColor')}`);
check('twenty students: at least 4 tops, 3 bottoms, 3 shoes', distinct('top') >= 4 && distinct('bottom') >= 3 && distinct('shoes') >= 3, `${distinct('top')}/${distinct('bottom')}/${distinct('shoes')}`);
check('twenty students: at least 15 different whole looks', new Set(twenty.map((r) => JSON.stringify(r.options))).size >= 15);
const merch = many.filter((r) => find('topColors', r.options.topColors).group === 'merch').length / many.length;
check('a mix of USC merchandise and ordinary clothes', merch > 0.2 && merch < 0.6, `${Math.round(merch * 100)}% merchandise`);
check('every catalog option turns up across 400 students', SLOTS.every((slot) => CATALOG[slot].every((e) => many.some((r) => r.options[slot] === e.id))), SLOTS.flatMap((slot) => CATALOG[slot].filter((e) => !many.some((r) => r.options[slot] === e.id)).map((e) => `${slot}:${e.id}`)).join(' '));
// Presentation does not steer anything else: each presentation gets every hairstyle and top
for (const p of CATALOG.presentation) { const own = many.filter((r) => r.options.presentation === p.id); check(`${p.id} students wear every hairstyle and top`, distinct('hairstyle', own) === CATALOG.hairstyle.length && distinct('top', own) === CATALOG.top.length); }

// ---------- overrides ----------
const fixed = generateAppearance('alpha', { top: 'hoodie', topColors: 'usc-cardinal', hairstyle: 'ponytail' });
check('overrides are honored and the rest stays seeded', fixed.options.top === 'hoodie' && fixed.options.topColors === 'usc-cardinal' && fixed.options.hairstyle === 'ponytail' && fixed.options.skin === a.options.skin);
const throws = (fn) => { try { fn(); return null; } catch (error) { return error.message; } };
check('an override that cannot be worn together is refused with the reason', /cannot/.test(throws(() => generateAppearance('alpha', { accessory: 'cap-black', hairstyle: 'top-bun' })) ?? ''));
check('an override with colors that do not fit is refused', /cannot use colors/.test(throws(() => generateAppearance('alpha', { top: 'jacket', topColors: 'usc-gold' })) ?? ''));
check('an unknown override name is refused', /Unknown appearance option/.test(throws(() => generateAppearance('alpha', { hat: 'big' })) ?? ''));

// ---------- saving and loading ----------
const saved = exportAppearance(a), loaded = importAppearance(saved);
check('a record survives saving and loading unchanged', loaded.problems.length === 0 && JSON.stringify(loaded.record) === JSON.stringify(a));
check('a loaded record builds the same look', JSON.stringify(resolveAppearance(loaded.record).look) === JSON.stringify(resolveAppearance(a).look));
const stale = JSON.parse(saved); stale.options.hairstyle = 'mullet-2019'; stale.options.topColors = 'retired-teal';
const recovered = resolveAppearance(stale);
check('unknown saved options fall back predictably and are reported', recovered.issues.length === 2 && recovered.look.hairstyle === CATALOG.hairstyle[0].recipe && JSON.stringify(recovered) === JSON.stringify(resolveAppearance(stale)));
check('strict reading refuses unknown saved options', /not in the catalog/.test(throws(() => resolveAppearance(stale, { strict: true })) ?? ''));
check('something that is not a record is refused', validateAppearance({ foo: 1 }).length > 0 && /Invalid/.test(throws(() => resolveAppearance({ foo: 1 })) ?? ''));

// ---------- the built figure ----------
const JOINTS = ['pelvis', 'spine', 'head', 'shoulderL', 'elbowL', 'shoulderR', 'elbowR', 'hipL', 'kneeL', 'ankleL', 'hipR', 'kneeR', 'ankleR'];
const at = (joint) => joint.position.toArray().map((v) => +v.toFixed(4)).join();
const { createCharacter } = await import('../src/character/character.js');
const base = createCharacter(); // the player, standing
check('the player default is unchanged: cardinal hoodie, gold USC, jeans, backpack', DEFAULT_LOOK.top === '#990000' && DEFAULT_LOOK.lettering === '#FFCC00' && DEFAULT_LOOK.topShape === 'hoodie' && DEFAULT_LOOK.hairstyle === 'short-swept' && DEFAULT_LOOK.backpack === '#3A3D45' && DEFAULT_LOOK.scale === 1 && base.group.scale.x === 1 && buildModel().look.top === '#990000');
let triangles = { min: Infinity, max: 0 }, meshes = { min: Infinity, max: 0 }, allJoints = true, grounded = true, samePivots = true, hairOnHead = true;
for (const record of many.slice(0, 120)) {
  const student = createStudent(record), model = student.group;
  model.updateWorldMatrix(true, true);
  let tris = 0, parts = 0; const shoes = new THREE.Box3(), head = new THREE.Box3();
  model.traverse((child) => {
    if (!child.isMesh) return;
    parts++; tris += (child.geometry.index ? child.geometry.index.count : child.geometry.attributes.position.count) / 3;
    if (child.name === 'shoe') shoes.expandByObject(child);
    if (child.name === 'head') head.expandByObject(child);
  });
  triangles = { min: Math.min(triangles.min, tris), max: Math.max(triangles.max, tris) }; meshes = { min: Math.min(meshes.min, parts), max: Math.max(meshes.max, parts) };
  const joints = Object.fromEntries(JOINTS.map((name) => [name, model.getObjectByName(name)]));
  if (JOINTS.some((name) => !joints[name])) allJoints = false;
  // Same skeleton for everyone: vertical joint positions never change (only shoulder and hip spacing may)
  if (JOINTS.some((name) => joints[name] && Math.abs(joints[name].position.y - base.group.getObjectByName(name).position.y) > 1e-6)) samePivots = false;
  if (Math.abs(shoes.min.y) > 0.006) grounded = false;
  const scale = student.look.scale, top = (BODY.ankle + BODY.shin + BODY.thigh + BODY.spine + BODY.neck + BODY.headCenter) * scale;
  if (head.max.y < top + 0.1 * scale || head.max.y > top + 0.26 * scale || head.min.y < top - 0.48 * scale) hairOnHead = false;
}
check('every student has the full set of joints', allJoints);
check('every student shares the skeleton (same joint heights)', samePivots);
check('shoes rest on the ground for every student', grounded);
check('hair stays on the head (no hair far above or below it)', hairOnHead);
check('heights stay between 1.6 and 1.9 m', CATALOG.height.every((h) => h.scale * 1.75 >= 1.6 && h.scale * 1.75 <= 1.9));
const shared = sharedCounts();
check('one body material and a handful of lettering images serve everyone', shared.bodyMaterials === 1 && shared.letteringImages <= 4, JSON.stringify(shared));
check('part shapes are shared between students', shared.partShapes < 120 * 9, `${shared.partShapes} shapes for 120 students`);

console.log(failed ? `${failed} of ${count} appearance checks FAILED` : `${count} appearance checks passed.`);
if (process.argv.includes('--report')) console.log({ trianglesPerStudent: triangles, meshesPerStudent: meshes, shared, catalog: Object.fromEntries(SLOTS.map((slot) => [slot, CATALOG[slot].length])) });
process.exit(failed ? 1 : 0);
