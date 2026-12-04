// The Credits page's contents, from the shared credits data (credits.js): one expandable section per kind
// of source, saying for each what it was used for, and whether it is drawn in the game or was only looked at.
// The long list of reference photographs (credits-references.js) is loaded the first time it is opened.
// Unknown creators and licenses are shown as such. No styling here: index.html styles .intro-credits-panel.
import { CREDIT_SECTIONS } from '../credits.js';

const escape = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const safeUrl = (url) => (/^https?:\/\//.test(url ?? '') ? url : null);
const link = (text, url) => (safeUrl(url) ? `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(text)}</a>` : escape(text));
const KIND = { shown: 'In the game', reference: 'Reference only', code: 'Runs or builds it' };
// A creator or license the records do not give, or give as unknown
const unknownText = (text) => !text || /^(unknown|not stated|not recorded|none)\b/i.test(text) || /^(assume |\(c\)$)/i.test(text);

function entryHtml(e) {
  return `<li class="credit-entry${e.unknown ? ' unknown' : ''}">
    <p class="credit-name">${link(e.name, e.url)}${e.by ? ` <span class="credit-by">${escape(e.by)}</span>` : ''}</p>
    ${e.license ? `<p class="credit-license"><span>License</span> ${link(e.license, e.licenseUrl)}${e.unknown ? ' <em class="credit-flag">Provenance not recorded</em>' : ''}</p>` : e.unknown ? '<p class="credit-license"><em class="credit-flag">Provenance not recorded</em></p>' : ''}
    ${e.used ? `<p class="credit-used">${escape(e.used)}</p>` : ''}
    ${e.links?.length ? `<p class="credit-links">${e.links.map((l) => link(l.text, l.url)).join(' · ')}</p>` : ''}
  </li>`;
}

// One reference item: what it is, who made it, its license, its page (each as recorded, or said to be unrecorded)
function referenceHtml(item) {
  const creator = unknownText(item.creator) ? `<em class="credit-flag">creator not recorded</em>${item.creator && !/^unknown$/i.test(item.creator) ? ` (${escape(item.creator)})` : ''}` : escape(item.creator);
  const license = unknownText(item.license) ? `<em class="credit-flag">license not stated</em>${item.license && !/^unknown$/i.test(item.license) ? ` (${escape(item.license)})` : ''}` : escape(item.license);
  return `<li><span class="ref-file">${escape(item.file)}</span> · ${creator} · ${license}${item.date ? ` · ${escape(item.date)}` : ''}${safeUrl(item.url) ? ` · ${link('source', item.url)}` : ' · <em class="credit-flag">no link recorded</em>'}${item.note ? `<br><small>${escape(item.note)}</small>` : ''}</li>`;
}
const groupHtml = (g) => `<details class="credit-group"><summary>${escape(g.subject)} <small>${g.items.length}</small></summary>
  ${g.note ? `<p class="credit-used">${escape(g.note)}</p>` : ''}<ul class="credit-refs">${g.items.map(referenceHtml).join('')}</ul></details>`;

function referencesHtml(r) {
  const count = (groups) => groups.reduce((n, g) => n + g.items.length, 0);
  const unrecorded = r.UNRECORDED_FOLDERS.reduce((n, f) => n + f.images, 0);
  const total = count(r.LANDMARK_PHOTOS) + count(r.STREET_PACK) + count(r.PROVENANCE_PACKS) + unrecorded;
  return `<p class="credit-count">${total} images and documents in all.</p>
    <h4>Landmarks</h4>${r.LANDMARK_PHOTOS.map(groupHtml).join('')}
    ${r.STREET_PACK.length ? `<h4>West 28th Street houses</h4>${r.STREET_PACK.map(groupHtml).join('')}` : ''}
    ${r.PROVENANCE_PACKS.length ? `<h4>Stadiums and tracks</h4>${r.PROVENANCE_PACKS.map(groupHtml).join('')}` : ''}
    ${unrecorded ? `<h4>No source recorded</h4><p class="credit-used">These ${unrecorded} images were supplied without any record of where they came from, who took them or under what terms. Some may be copies of images listed above.</p>
      <ul class="credit-refs">${r.UNRECORDED_FOLDERS.map((f) => `<li><span class="ref-file">${escape(f.folder)}</span> · ${f.images} image${f.images === 1 ? '' : 's'} · <em class="credit-flag">provenance not recorded</em></li>`).join('')}</ul>` : ''}`;
}

// Fills `container` with the sections. -> { opened }: nothing to call; the reference list loads itself when opened
export function renderCredits(container) {
  container.innerHTML = CREDIT_SECTIONS.map((s) => `
    <details class="credit-section" data-id="${s.id}" data-kind="${s.kind}">
      <summary><span class="credit-title">${escape(s.title)}</span><span class="credit-kind">${KIND[s.kind] ?? ''}</span></summary>
      ${s.about ? `<p class="credit-about">${escape(s.about)}</p>` : ''}
      ${s.entries?.length ? `<ul class="credit-entries">${s.entries.map(entryHtml).join('')}</ul>` : ''}
      ${s.references ? '<div class="credit-references" aria-live="polite"><p class="credit-count">Loading the list…</p></div>' : ''}
    </details>`).join('');
  const holder = container.querySelector('.credit-references');
  let loading = null;
  holder?.closest('details').addEventListener('toggle', (event) => {
    if (!event.target.open || loading) return;
    loading = import('../credits-references.js')
      .then((r) => { holder.innerHTML = referencesHtml(r); })
      .catch(() => { holder.innerHTML = '<p class="credit-count">The list could not be loaded. It is kept in LANDMARKS.md in the project.</p>'; loading = null; });
  });
}
