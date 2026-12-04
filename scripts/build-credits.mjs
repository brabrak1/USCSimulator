// Writes src/credits-references.js: the reference material behind the campus (photographs, documents),
// for the Credits page, from the records kept with it. Nothing here is drawn in the game.
//   LANDMARKS.md, "Reference photos": one table per landmark, a row per image (source, creator, license)
//   Additional Source Imagery/ (git-ignored, on the machine that has the packs):
//     28th Street references/*/sources.json        one record per image
//     Coliseum, Track and Rawlinson: provenance/download-sources.json   documents and photographs collected
//     every other folder: images with no source recorded, counted and listed as such
// Only what the records say is copied: an unknown creator or license stays unknown.
// Run with: npm run credits   (again whenever those records change; run it where the packs are,
// or the packs' entries are left as they were)
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';

const root = new URL('..', import.meta.url).pathname;
const OUT = `${root}src/credits-references.js`;
const PACKS = `${root}Additional Source Imagery/`;
const clean = (text) => String(text ?? '').replace(/`/g, '').replace(/\s+/g, ' ').trim();
const firstUrl = (text) => String(text ?? '').match(/https?:\/\/[^\s|,)]+/)?.[0] ?? null;

// ---------- LANDMARKS.md: the reference photo tables ----------
function landmarkPhotos() {
  const lines = readFileSync(`${root}LANDMARKS.md`, 'utf8').split('\n');
  const start = lines.findIndex((l) => /^## Reference photos/.test(l));
  const groups = [];
  let group = null, header = null;
  for (const line of lines.slice(start + 1)) {
    if (/^## /.test(line)) break; // the next chapter
    const heading = line.match(/^### (.*)/);
    if (heading) { group = { subject: clean(heading[1].replace(/ reference images$/i, '')), note: '', items: [] }; groups.push(group); header = null; continue; }
    if (!group) continue;
    if (!line.startsWith('|')) {
      header = null;
      // A source named in the text (Michelson Hall: the architects' page) when the table has no source column
      if (!group.note && /^Photographs on/.test(line)) group.note = clean(line);
      else if (group.note && !group.note.endsWith('.') && line.trim()) group.note = clean(`${group.note} ${line}`);
      continue;
    }
    const cells = line.split('|').slice(1, -1).map(clean);
    if (cells.every((c) => /^-+$/.test(c))) continue;
    if (!header) { header = cells.map((c) => c.toLowerCase()); continue; }
    const at = (name) => { const i = header.findIndex((h) => h.includes(name)); return i < 0 ? '' : cells[i]; };
    let item;
    if (header.includes('source and license')) {
      // "Wikimedia Commons, <url>, by <creator>, <license> (<date>)"
      const text = at('source and license');
      const m = text.match(/^(.*?), (https?:\/\/\S+?), by (.+?), (.+?)(?: \(([^)]*)\))?$/);
      item = m ? { file: cells[0], url: m[2], creator: m[3], license: m[4], date: m[5] ?? '' } : { file: cells[0], url: firstUrl(text), creator: '', license: '', note: text };
    } else if (header.some((h) => h.includes('source page'))) {
      // "same" (or "cello page above"): as the row above
      const before = group.items.at(-1) ?? {}, source = at('source page'), creator = at('creator');
      item = { file: cells[0], url: firstUrl(source) ?? (/same|above/i.test(source) ? before.url : null), creator: /^same$/i.test(creator) ? before.creator : creator, license: at('license') };
    } else {
      // No source column (Michelson Hall): the group's note names the source
      item = { file: cells[0], url: firstUrl(group.note), creator: '', license: '' };
    }
    group.items.push(item);
  }
  return groups.filter((g) => g.items.length);
}

// ---------- the packs beside the project (only where they are) ----------
function streetPack() {
  const dir = `${PACKS}28th Street references/`;
  if (!existsSync(dir)) return null;
  const houses = [];
  for (const folder of readdirSync(dir).sort()) {
    const file = `${dir}${folder}/sources.json`;
    if (!existsSync(file)) continue;
    const record = JSON.parse(readFileSync(file, 'utf8'));
    const files = Array.isArray(record) ? record : record.files ?? [];
    const occupant = clean(record.occupant).split(/ \(|\. |; /)[0];
    // Named by its record (address: occupant), else by its folder ('07-zeta-beta-tau-742': 'Zeta Beta Tau, 742')
    const fromFolder = folder.replace(/^\d+-/, '').split('-').map((w) => (/^\d/.test(w) ? w : w[0].toUpperCase() + w.slice(1))).join(' ').replace(/ (\d+)$/, ', $1');
    houses.push({
      subject: [clean(record.address).replace(/, Los Angeles.*$/, ''), occupant].filter(Boolean).join(': ') || fromFolder,
      items: files.map((f) => ({ file: clean(f.file), url: f.page_url || f.image_url || null, creator: clean(f.photographer_owner), license: clean(f.license), date: clean(f.date) })),
    });
  }
  return houses.filter((h) => h.items.length);
}
// A pack's provenance/download-sources.json: what was downloaded and kept (not what failed or was curated out)
const PROVENANCE = [
  // As LANDMARKS.md says: the 2015 concept renderings and the NPS nomination (before the renovation) were not used as evidence
  { subject: 'Los Angeles Memorial Coliseum', file: 'Coliseum references/provenance/download-sources.json', unused: ['usc-renovation-concepts-2015', 'nps-historic-nomination'] },
  { subject: 'Rawlinson Stadium, Loker Track Stadium and the Colich Center', file: 'Track and Rawlinson references/pack-documents/provenance/download-sources.json', unused: [] },
];
function provenancePacks() {
  if (!existsSync(PACKS)) return null;
  return PROVENANCE.filter((p) => existsSync(`${PACKS}${p.file}`)).map((p) => ({
    subject: p.subject,
    items: JSON.parse(readFileSync(`${PACKS}${p.file}`, 'utf8'))
      .filter((s) => s.status === 'downloaded' && !p.unused.includes(s.id))
      .map((s) => {
        const note = clean(s.note);
        const page = note.match(/Source page: (https?:\/\/\S+)/)?.[1]?.replace(/[.,;]$/, ''); // a photograph: its page, not the image's address
        const credit = note.match(/credits ([A-Z][\w.' -]+?)\.?$/)?.[1] ?? '';
        return {
          file: clean(s.file).split('/').pop(), url: page ?? s.url,
          creator: credit ? `${credit} (as credited on the architects' page)` : '',
          license: /ODbL/.test(note) || /^https:\/\/api\.openstreetmap\.org\//.test(s.url) ? 'ODbL (OpenStreetMap contributors)' : '',
          note: clean(note.replace(/Source page: \S+/, '').replace(/reference only[^.]*\.?/i, '').replace(/^Primary project source photograph\.\s*/, '')),
        };
      }),
  })).filter((p) => p.items.length);
}
// Folders of images with no record of where they came from: each image no record above names
// (a name matches with a download's size suffixes taken off: 1280px-…, …-1900-1600x1069)
function unrecordedFolders(recordedFiles) {
  if (!existsSync(PACKS)) return null;
  const recorded = new Set(['28th Street references', 'Coliseum references', 'Track and Rawlinson references']);
  const stem = (name) => name.toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/^\d+px-/, '').replace(/(-\d{3,4})?-\d{3,4}x\d{3,4}$/, '');
  const known = [...recordedFiles].map(stem).filter((k) => k.length > 6);
  const isKnown = (name) => { const s = stem(name); return known.some((k) => s === k || s.startsWith(k) || k.startsWith(s)); };
  const images = (dir) => readdirSync(dir).reduce((n, name) => {
    const path = `${dir}/${name}`;
    if (statSync(path).isDirectory()) return n + images(path);
    return n + (/\.(jpe?g|png|webp|heic|gif|tiff?)$/i.test(name) && !isKnown(name) ? 1 : 0);
  }, 0);
  return readdirSync(PACKS).filter((name) => !recorded.has(name) && statSync(`${PACKS}${name}`).isDirectory())
    .sort().map((name) => ({ folder: name, images: images(`${PACKS}${name}`) })).filter((f) => f.images > 0);
}

// ---------- write ----------
const previous = existsSync(OUT) ? await import(`${OUT}?${Date.now()}`).catch(() => null) : null;
const landmarks = landmarkPhotos(), street = streetPack() ?? previous?.STREET_PACK ?? [], packs = provenancePacks() ?? previous?.PROVENANCE_PACKS ?? [];
const recordedFiles = [landmarks, street, packs].flat().flatMap((g) => g.items.map((i) => i.file));
const data = {
  LANDMARK_PHOTOS: landmarks,
  STREET_PACK: street,
  PROVENANCE_PACKS: packs,
  UNRECORDED_FOLDERS: unrecordedFolders(recordedFiles) ?? previous?.UNRECORDED_FOLDERS ?? [],
};
const strip = (list) => JSON.parse(JSON.stringify(list, (k, v) => (v === '' || v === null ? undefined : v)));
const text = `// GENERATED by scripts/build-credits.mjs (npm run credits) from LANDMARKS.md and the reference packs'
// own records. Do not edit by hand. Reference material only: none of it is drawn in the game or shipped
// with it. Each item: file, url, creator, license, date, note, as the record gives them (absent: not recorded).
${Object.entries(data).map(([name, list]) => `export const ${name} = ${JSON.stringify(strip(list), null, 1).replace(/\n\s*/g, ' ')};`).join('\n')}
`;
writeFileSync(OUT, text);
const count = (groups) => groups.reduce((n, g) => n + (g.items?.length ?? 0), 0);
console.log(`src/credits-references.js: ${count(data.LANDMARK_PHOTOS)} landmark photos in ${data.LANDMARK_PHOTOS.length} groups, ${count(data.STREET_PACK)} 28th Street images, ${count(data.PROVENANCE_PACKS)} items from ${data.PROVENANCE_PACKS.length} packs' records, ${data.UNRECORDED_FOLDERS.reduce((n, f) => n + f.images, 0)} images in ${data.UNRECORDED_FOLDERS.length} folders without records`);
