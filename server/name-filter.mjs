// The word filter for display names, the only words players write themselves
// (chat is preset messages, chat-messages.js): slurs and a few hateful phrases, in any of the usual disguises (n.o d.o.t.s, sp aces, 1337 digits,
// stretched letters, accents, look-alike letters from other alphabets, a star
// for a vowel), and the plainest hateful sentences about a group. It knows words,
// not meaning: a nasty name in ordinary words can get past it, which is what
// blocking a player is for.
//
// The words are kept in ROT13 so that nobody reading the code has to read
// them. To add one: node -e "console.log('word'.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97)))"

const rot13 = (text) => text.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));
const list = (text) => rot13(text).split(/\s+/).filter(Boolean);

// Never innocent: refused inside longer words, and split by spaces anywhere
const CORE = list('avttre avttn snttbg avtyrg cbepuzbaxrl whatyrohaal pnzrywbpxrl fnaqavt urvyuvgyre fvrturvy tnfgurwrjf xvyylbhefrys');
// Refused inside longer words, but split only letter by letter ("wet back home" is a real sentence)
const SOLID = list('jrgonpx enturnq gbjryurnq wvtnobb cnwrrg furznyr mvccreurnq ornare');
// Short or found inside innocent words: refused only as whole words (with an s or es)
const WORDS = list('fcvp pbba puvax tbbx xvxr snt avt genaal genaavr wnc cnxv lvq urro xnssve xlf ergneq ergneqrq');
// Not slurs, but nobody's name
const NAME_WORDS = list('uvgyre anmv ubybpnhfg encvfg cnrqb crqb');
const NUMBERS = /(^|\D)1488(\D|$)/;
// Hate aimed at a group, in ordinary words: "… all <group>", "<group> should …", "<group> are animals", "go back to …"
const GROUP = '(?:the )?(?:blacks?|black people|africans?|jews?|jewish people|asians?|asian people|chinese(?: people)?|mexicans?|latin[oax]s?|hispanics?|muslims?|arabs?|indians?|immigrants?|gays?|gay people|trans people|whites?|white people)';
const HATE = new RegExp([
  `\\b(?:hate|kill|gas|lynch|deport|exterminate|hang|burn|shoot|enslave|fuck) (?:all |all of |every |those |these |you |u )*${GROUP}\\b(?! (?:friday|coffee|tea|food|tie|shirt|hole|ice|bean|history|people food))`,
  `\\b${GROUP} (?:should|must|need to|deserve to|have to|gotta) (?:all )?(?:die|be (?:killed|shot|gassed|hanged|lynched|deported|enslaved)|go back)`,
  `\\b${GROUP} (?:are|r) (?:all )?(?:\\w+ )?(?:animals|monkeys|apes|subhuman|inferior|vermin|rats|parasites|criminals|dirty|filthy|disgusting|stupid|thieves|terrorists)`,
  '\\bgo back to (?:africa|mexico|china|india|asia|your (?:own )?country)\\b', '\\b(?:white (?:power|supremacy)|sieg heil|gas chambers?)\\b',
].join('|'));
// Innocent words with one of the above inside
const INNOCENT = new RegExp(list('favttre favttrerq favttrevat favttref').sort((a, b) => b.length - a.length).join('|'), 'g');

const LOOKALIKE = new Map(Object.entries({
  а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', ї: 'i', ј: 'j', ѕ: 's', һ: 'h', к: 'k', м: 'm', т: 't', в: 'b', н: 'n', п: 'n', и: 'n', г: 'r', ԛ: 'q', ԝ: 'w', ё: 'e', ԁ: 'd', ɡ: 'g',
  α: 'a', ε: 'e', ο: 'o', ι: 'i', κ: 'k', ν: 'v', η: 'n', ρ: 'p', τ: 't', υ: 'u', χ: 'x', β: 'b', σ: 'o',
  ɴ: 'n', ɪ: 'i', ɢ: 'g', ʀ: 'r', ᴇ: 'e', ᴀ: 'a', ᴋ: 'k', ᴏ: 'o', ᴛ: 't', ꜰ: 'f', ᴄ: 'c', ᴘ: 'p', ꜱ: 's', ʏ: 'y', ᴊ: 'j', ᴅ: 'd', ʟ: 'l', ʜ: 'h', ᴜ: 'u', ʙ: 'b',
  ı: 'i', ł: 'l', ø: 'o', đ: 'd', ß: 'ss', æ: 'ae', ŋ: 'n', ħ: 'h', ŧ: 't', ƒ: 'f', ə: 'e', ɛ: 'e', ɑ: 'a',
}));
const LEET = { 0: 'o', 3: 'e', 4: 'a', 5: 's', 6: 'g', 7: 't', 8: 'b', 9: 'g', '@': 'a', $: 's', '€': 'e', '£': 'l', '¥': 'y', '¢': 'c', '+': 't', '(': 'c' };
const ONES = /[1!|]/g;

// Lower case, without accents, look-alike letters as the Latin ones
const plainLetters = (text) => [...text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()].map((c) => LOOKALIKE.get(c) ?? c).join('');

// A word as a pattern: every letter may be stretched, and a vowel may be a star or the like
const letter = (c) => ('aeiou'.includes(c) ? `(?:${c}+|[*#%])` : `${c}+`);
const solid = (word) => [...word].map(letter).join('');
const spelled = (word) => [...word].map(letter).join(' +'); // l e t t e r  b y  l e t t e r
const spread = (word) => [...word].map(letter).join(' *');
const or = (words, shape) => words.map(shape).join('|');
const INSIDE = new RegExp(or([...CORE, ...SOLID], solid));
const SPREAD = new RegExp(`(?:^| )(?:${or(CORE, spread)})(?: *s)?(?= |$)`);
const SPELLED = new RegExp(`(?:^| )(?:${or([...SOLID, ...WORDS], spelled)})(?= |$)`);
const wholeWords = (words) => new RegExp(`(?:^| )(?:${or(words, solid)})(?:e*[sz]+)?(?= |$)`);
const WHOLE = wholeWords([...WORDS, ...NAME_WORDS]);

// The ways a disguised text may be meant: digits and signs as letters or as nothing, punctuation inside a word or between words
function readings(text) {
  const base = plainLetters(text), out = new Set();
  const leet = (t, one) => t.replace(ONES, one).replace(/[^a-z\s]/g, (c) => LEET[c] ?? c);
  const trimmed = base.replace(/[^\p{L}\p{N}\s]+(?=\s|$)/gu, ''); // "word!!" without the marks
  const bare = base.replace(/[0-9]+(?=[^\p{L}\p{N}]|$)/gu, ''); // "word123" without the number
  for (const t of [base, leet(base, 'i'), leet(base, 'l'), leet(trimmed, 'i'), leet(trimmed, 'l'), leet(bare, 'i')]) {
    out.add(t.replace(/[^a-z\s*#%]/g, '').replace(/\s+/g, ' ').trim()); // p.u.n.c.t.u.a.t.i.o.n dropped
    out.add(t.replace(/[^a-z*#%]+/g, ' ').trim()); // ...or a gap
  }
  return out;
}

// -> true when the name has a slur in it
export function hasSlur(text) {
  if (NUMBERS.test(text.normalize('NFKC'))) return true;
  for (const reading of readings(text)) {
    const t = reading.replace(INNOCENT, '');
    if (INSIDE.test(t) || SPREAD.test(t) || SPELLED.test(t) || WHOLE.test(t) || HATE.test(t)) return true;
  }
  return false;
}
