// Checks the student appearance catalog and generator, without a browser.
// Run with: node scripts/check-appearance.mjs   (part of npm run check)
import { CATALOG, CATALOG_VERSION, SCHEMA_VERSION, GENERATOR_VERSION, SLOTS, SLOTS_V1, find, inVersion } from '../src/character/catalog.js';
import { generateAppearance, generateGroup, validateAppearance, resolveAppearance, exportAppearance, importAppearance, migrateAppearance } from '../src/character/appearance.js';
import { readFileSync } from 'node:fs';

let failed = 0, count = 0;
function check(name, ok, detail = '') { count++; if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); } }

// The shape recipes need a drawing canvas only for lettering; a stand-in is enough here
const anything = () => new Proxy(function () {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : anything()), apply: () => anything(), set: () => true });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => anything() }) };
const THREE = await import('three');
const { HAIR } = await import('../src/character/recipes-hair.js');
const { TOPS, BOTTOMS, SHOES } = await import('../src/character/recipes-clothes.js');
const { BACKPACKS, ACCESSORIES, HEADWEAR, BAGS } = await import('../src/character/recipes-extras.js');
const { studentLook, ORIGINAL_STUDENTS } = await import('../src/npc/roster.js');
const { NPC } = await import('../src/config.js');
const { buildModel, DEFAULT_LOOK } = await import('../src/character/model.js');
const { BODY, sharedCounts } = await import('../src/character/parts.js');
const { createStudent } = await import('../src/character/student.js');

// ---------- the catalog ----------
check('every slot has entries with unique ids', SLOTS.every((slot) => CATALOG[slot]?.length && new Set(CATALOG[slot].map((e) => e.id)).size === CATALOG[slot].length));
const recipes = { hairstyle: HAIR, top: TOPS, bottom: BOTTOMS, shoes: SHOES, backpack: BACKPACKS, accessory: ACCESSORIES, headwear: HEADWEAR, bag: BAGS };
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
const current = (slot) => CATALOG[slot].filter((e) => inVersion(e, GENERATOR_VERSION));
check('every current catalog option turns up across 400 students', SLOTS.every((slot) => current(slot).every((e) => many.some((r) => r.options[slot] === e.id))), SLOTS.flatMap((slot) => current(slot).filter((e) => !many.some((r) => r.options[slot] === e.id)).map((e) => `${slot}:${e.id}`)).join(' '));
const old400 = generateGroup('survey', 400, { version: 1 });
check('generator 1 never picks an option added later, and every one of its own turns up', old400.every((r) => SLOTS_V1.every((slot) => r.options[slot] === null || inVersion(find(slot, r.options[slot]), 1))) && SLOTS_V1.every((slot) => CATALOG[slot].filter((e) => inVersion(e, 1)).every((e) => old400.some((r) => r.options[slot] === e.id))));
check('generator 1 records have no headwear or bag slot in use', old400.every((r) => (r.options.headwear ?? 'none') === 'none' && (r.options.bag ?? 'none') === 'none'));
check('a cap and a crossbody bag can be worn together (separate slots)', many.some((r) => r.options.headwear.startsWith('cap') && r.options.bag.startsWith('crossbody')));
check('no generated hat sits on big hair, no crossbody with a full backpack', many.every((r) => !(r.options.headwear !== 'none' && ['curly-volume', 'top-bun'].includes(r.options.hairstyle)) && !(r.options.bag !== 'none' && ['classic', 'slim'].includes(r.options.backpack))));
// Presentation does not steer anything else: each presentation gets every hairstyle and top
for (const p of CATALOG.presentation) { const own = many.filter((r) => r.options.presentation === p.id); check(`${p.id} students wear every hairstyle and top`, distinct('hairstyle', own) === CATALOG.hairstyle.length && distinct('top', own) === CATALOG.top.length); }

// ---------- Phase 17: the original 40 kept, the new options and palettes ----------
const fixture = JSON.parse(readFileSync(new URL('./fixtures/students-v1.json', import.meta.url), 'utf8')).records;
const sameOld = (n) => { const now = studentLook(NPC.seed, n), was = fixture[n - 1]; return SLOTS_V1.every((slot) => now.options[slot] === was.options[slot]) && now.seed === was.seed && now.id === was.id; };
check('the original 40 students keep exactly the appearance saved before the catalog grew', fixture.length === ORIGINAL_STUDENTS && Array.from({ length: ORIGINAL_STUDENTS }, (_, i) => i + 1).every(sameOld), Array.from({ length: 40 }, (_, i) => i + 1).filter((n) => !sameOld(n)).join(' '));
check('...and build the same look as their saved (schema 1) records', fixture.every((was, i) => JSON.stringify(resolveAppearance(was).look) === JSON.stringify(resolveAppearance(studentLook(NPC.seed, i + 1)).look)));
check('a schema 1 record is upgraded with an empty headwear and bag slot, nothing else changed', fixture.every((was) => { const m = migrateAppearance(was); return m.schema === SCHEMA_VERSION && m.options.headwear === 'none' && m.options.bag === 'none' && SLOTS_V1.every((slot) => m.options[slot] === was.options[slot]); }));
const newbies = Array.from({ length: 110 }, (_, i) => studentLook(NPC.seed, i + 41));
check('students 41 to 150 have stable ids and looks, made by the newest generator', newbies.every((r, i) => r.id === `student-${i + 41}` && JSON.stringify(r) === JSON.stringify(studentLook(NPC.seed, i + 41))) && newbies.some((r) => SLOTS.some((slot) => find(slot, r.options[slot])?.since === 2)));
const NEW_SHAPES = { top: ['polo', 'long-sleeve-tee', 'oversized-tee', 'quarter-zip', 'overshirt', 'varsity'], bottom: ['cargo', 'athletic-shorts', 'pleated-skirt', 'wide-leg'], shoes: ['runner', 'chunky', 'slides'], headwear: ['beanie', 'bucket-hat'], bag: ['crossbody'] };
const oldRecipes = (slot) => new Set(CATALOG[slot].filter((e) => inVersion(e, 1)).map((e) => e.recipe));
const added = Object.entries(NEW_SHAPES).flatMap(([slot, list]) => list.map((recipe) => [slot, recipe]));
check('at least 16 new modeled options, each its own recipe (a new shape, not a recolor)', added.length >= 16 && added.every(([slot, recipe]) => recipes[slot][recipe] && !oldRecipes(slot).has(recipe) && CATALOG[slot].some((e) => e.recipe === recipe && e.since === 2)), added.length);
const PALETTE_SLOTS = ['topColors', 'bottomColors', 'shoeColors'];
const newPalettes = PALETTE_SLOTS.flatMap((slot) => CATALOG[slot].filter((e) => e.since === 2));
check('at least 8 new color palettes', newPalettes.length >= 8, newPalettes.length);
// Each new shape changes the built figure's geometry compared with every older shape in its slot
const lookKey = { top: 'topShape', bottom: 'bottomShape', shoes: 'shoeShape', headwear: 'headwear', bag: 'bag' };
const signature = (look) => { const m = buildModel(look); let n = 0; const box = new THREE.Box3(); m.group.updateWorldMatrix(true, true); m.group.traverse((c) => { if (c.isMesh) { n += c.geometry.attributes.position.count; box.expandByObject(c); } }); return `${n}|${box.min.toArray().map((v) => v.toFixed(3))}|${box.max.toArray().map((v) => v.toFixed(3))}`; };
const plain = { ...DEFAULT_LOOK, backpack: null };
const distinctShape = added.filter(([slot, recipe]) => { if (!(slot in lookKey)) return true; const mine = signature({ ...plain, [lookKey[slot]]: recipe }); return ![...oldRecipes(slot)].filter(Boolean).some((r) => signature({ ...plain, [lookKey[slot]]: r }) === mine); });
check('every new option builds a figure shaped differently from all older options in its slot', distinctShape.length === added.length, added.filter((a) => !distinctShape.includes(a)).map((a) => a.join(':')).join(' '));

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
