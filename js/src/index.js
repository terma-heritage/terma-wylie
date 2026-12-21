/*
  Terma Wylie: Tibetan script <-> Wylie (EWTS), for text as people really type and paste it.
  Apache-2.0 · see NOTICE for the work this builds on.

    convertMixed(text)    -> Tibetan for a mix of Wylie, pasted Tibetan, [English] and emoji
    toWylieMixed(unicode) -> { text, warnings }  Tibetan -> Wylie, English kept in [brackets]
    toUnicode(wylie)      -> { text, warnings }  Wylie -> Tibetan, the engine alone (NFC)
    toWylie(unicode)      -> { text, warnings }  Tibetan -> Wylie, the engine alone
    analyze(syllable)     -> { wylie, unicode, warnings, ok }   one tsheg-bar, cached
    tokenize(text)        -> lines of tokens (Tibetan syllables, Wylie chunks, English, spaces)
    convertLine(tokens)   -> per-token output, for editors that show warnings under each word
    markEnglish(text)     -> pasted Tibetan with its English runs put in [brackets]
    stats(unicode)        -> { syllables, shad, chars, minutes }
    publicText(s)         -> s without private-use code points (every output goes through it)

  The EWTS engine is vendored, unmodified, in ./vendor (Roger Espel Llima's converter, Apache-2.0).
*/
import { EwtsConverter } from './vendor/EwtsConverter.mjs';

export const TIBETAN_RE = /[ༀ-࿿]/;
export const TSHEG = '་';
export const NB_TSHEG = '༌';
export const SHAD = '།';
export const NYIS_SHAD = '༎';

const converter = new EwtsConverter({
  check: true,
  check_strict: true,
  sloppy: false,
  fix_spacing: true,
  leave_dubious: false,
  pass_through: true,
});

function cleanWarnings(list) {
  return list.map((w) => w.replace(/^line \d+:\s*/, ''));
}

export function toUnicode(wylie) {
  const text = converter.to_unicode(String(wylie)).normalize('NFC');
  return { text, warnings: cleanWarnings(converter.get_warnings()) };
}

export function toWylie(unicode) {
  const text = converter.to_ewts(String(unicode).normalize('NFC'));
  return { text, warnings: cleanWarnings(converter.get_warnings()) };
}

/* Tibetan -> Wylie for text that has English in it: each English run goes in [brackets] (EWTS's mark for
   text that is not Tibetan), only the Tibetan goes through the engine, and spaces, emoji and other symbols stay
   as they are, so convertMixed gives the same text back: སྐད། Hello -> "skad/ [Hello]". */
const TIBETAN_RUN = /([ༀ-࿿](?:[ༀ-࿿ \t]*[ༀ-࿿])?)/;

export function toWylieMixed(unicode) {
  const warnings = [];
  const text = bracketEnglish(String(unicode).normalize('NFC'))
    .split(/(\[[^\]\n]*\])/)
    .map((part, i) => {
      if (i % 2) return part;
      return part.split(TIBETAN_RUN).map((piece, j) => {
        if (!(j % 2)) return piece;
        const r = toWylie(piece);
        warnings.push(...r.warnings.filter((w) => w !== 'No Tibetan characters found!'));
        return r.text;
      }).join('');
    })
    .join('');
  return { text, warnings };
}

const NO_TIBETAN = 'No Tibetan characters found!';
const cache = new Map();

export function analyze(syllable) {
  const hit = cache.get(syllable);
  if (hit) return hit;
  const unicode = converter.to_unicode(syllable).normalize('NFC');
  const warnings = cleanWarnings(converter.get_warnings()).filter((w) => w !== NO_TIBETAN);
  const result = { wylie: syllable, unicode, warnings, ok: warnings.length === 0 };
  if (cache.size > 4000) cache.clear();
  cache.set(syllable, result);
  return result;
}

/* A line is split into tokens:
     bo  a run of Tibetan Unicode, one syllable (with its trailing tsheg/shad) per token
     en  text that is not Wylie and is shown as it is: [anything in brackets] (the EWTS mark for
         non-Tibetan text; the brackets are not shown), or a run with no ASCII in it (emoji, ★)
     wy  a run of non-space, non-Tibetan characters: one Wylie tsheg-bar
     sp  a run of spaces or tabs
   Each token carries its [start, end) offsets into the original text; an en token also carries
   `lit`, the text it shows. */
export function tokenize(text) {
  const lines = [];
  let pos = 0;
  const raws = String(text).split('\n');
  for (const raw of raws) {
    const tokens = [];
    const re = /(\[[^\]\n]*\])|([ༀ-࿿]+)|([^\S\n]+)|([^\sༀ-࿿[]+|\[)/g;
    let m;
    while ((m = re.exec(raw))) {
      const start = pos + m.index;
      const end = start + m[0].length;
      if (m[1]) {
        tokens.push({ type: 'en', text: m[1], lit: m[1].slice(1, -1), start, end });
      } else if (m[2]) {
        const sub = /[^་-༔]+[་-༔]*|[་-༔]+/g;
        let s;
        while ((s = sub.exec(m[2]))) {
          tokens.push({ type: 'bo', text: s[0], start: start + s.index, end: start + s.index + s[0].length });
        }
      } else if (m[3]) {
        tokens.push({ type: 'sp', text: m[3], start, end });
      } else if (/^[^\x00-\x7f]+$/.test(m[4])) {
        tokens.push({ type: 'en', text: m[4], lit: m[4], start, end });
      } else {
        tokens.push({ type: 'wy', text: m[4], start, end });
      }
    }
    lines.push({ start: pos, end: pos + raw.length, tokens });
    pos += raw.length + 1;
  }
  return lines;
}

/* Only public Unicode reaches the output: private-use code points are dropped, and a run
   of yig mgo before ༅ is shortened to the usual ༄༅. */
export function publicText(s) {
  return String(s).replace(/[-]/g, '').replace(/༄{2,}(?=༅)/g, '༄');
}

const ENDS_SHAD = /[།༎༔]$/;
const ENDS_TSHEG = /[་༌]$/;
const STARTS_PUNCT = /^[་༌།༎༔]/;
const STARTS_SHAD = /^[།༎]/;

/* Space rule (in Wylie a space is a tsheg):
     at the start of a line a space is dropped; next to English it stays a space; after a shad
     it is a real space; between two runs of Tibetan Unicode (pasted text) it stays as it was;
     when the previous chunk already ends in a tsheg or a space it is dropped; before Tibetan
     punctuation it is dropped; otherwise it becomes a tsheg. */
export function convertLine(tokens) {
  const parts = [];
  let prevOut = '';
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === 'sp') {
      const prev = tokens[i - 1];
      const next = tokens[i + 1];
      let out;
      if (prevOut === '' || /\s$/.test(prevOut)) out = '';
      else if (prev.type === 'en' || (next && next.type === 'en')) out = t.text;
      else if (ENDS_SHAD.test(prevOut)) out = ' ';
      else if (prev.type === 'bo' && next && next.type === 'bo') out = t.text;
      else if (ENDS_TSHEG.test(prevOut)) out = '';
      else if (next && next.type === 'bo' && STARTS_PUNCT.test(next.text)) out = '';
      /* a space typed before a shad is spacing, not a tsheg: "rgyal ba /" is རྒྱལ་བ། (the tsheg after ང is
         added below, in the wy branch) */
      else if (next && next.type === 'wy' && STARTS_SHAD.test(analyze(next.text).unicode)) out = '';
      else out = TSHEG;
      parts.push({ token: t, out, warnings: [] });
      prevOut += out;
    } else if (t.type === 'bo') {
      const out = publicText(t.text.normalize('NFC'));
      parts.push({ token: t, out, warnings: [] });
      prevOut += out;
    } else if (t.type === 'en') {
      const out = publicText(t.lit);
      parts.push({ token: t, out, warnings: [] });
      prevOut += out;
    } else {
      const a = analyze(t.text);
      /* Tibetan writes a tsheg between ང and a shad (ང་།), whether or not the typist left a space:
         "byung/" and "byung /" both give བྱུང་། */
      let out = publicText(a.unicode).replace(/ང([།༎])/g, 'ང་$1');
      if (STARTS_SHAD.test(out) && /ང$/.test(prevOut)) out = TSHEG + out;
      parts.push({ token: t, out, warnings: a.warnings });
      prevOut += out;
    }
  }
  return parts;
}

export function convertMixed(text) {
  return tokenize(text)
    .map((line) => convertLine(line.tokens).map((p) => p.out).join(''))
    .join('\n');
}

/* Pasted text that has Tibetan in it: each run of English (letters or figures between the
   Tibetan) goes in [brackets], so it stays English instead of being read as Wylie. */
/* An English run: ASCII (but not [ ]) and Latin letters, with at least one letter or figure; emoji and other
   symbols stay outside the brackets. */
const ENGLISH_RUN = /[\x20-\x5a\x5c\x5e-\x7e\u00a0-\u024f\u2010-\u2027]*[A-Za-z0-9][\x20-\x5a\x5c\x5e-\x7e\u00a0-\u024f\u2010-\u2027]*/g;

export function markEnglish(text) {
  if (!TIBETAN_RE.test(text)) return text;
  return bracketEnglish(text);
}

function bracketEnglish(text) {
  return text.replace(ENGLISH_RUN, (run) => {
    const [, lead, body, trail] = run.match(/^(\s*)([\s\S]*?)(\s*)$/);
    return `${lead}[${body}]${trail}`;
  });
}

const LETTER = /[ཀ-ཬྈ-ྌ]/;
const SHADS = /[།༎༑༔]/g;

export function stats(unicode) {
  const chunks = unicode.split(/[་༌།༎༔\s]+/);
  let syllables = 0;
  for (const c of chunks) if (LETTER.test(c)) syllables++;
  const shad = (unicode.match(SHADS) || []).length;
  const chars = [...unicode.replace(/\s/g, '')].length;
  const minutes = syllables / 160; /* an estimate: about 160 syllables a minute */
  return { syllables, shad, chars, minutes };
}
