// Behaviour of the layer: the space rule, English and emoji, the tokenizer, warnings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toUnicode, analyze, tokenize, convertLine, convertMixed, stats } from '../src/index.js';

const U = (w) => toUnicode(w).text;

test('prefixes, superscripts, subscripts, suffixes', () => {
  const cases = {
    'bkra shis bde legs/': 'བཀྲ་ཤིས་བདེ་ལེགས།',
    'sangs rgyas': 'སངས་རྒྱས',
    "'jam dpal dbyangs": 'འཇམ་དཔལ་དབྱངས',
    bsgrubs: 'བསྒྲུབས',
    brgyad: 'བརྒྱད',
    mkhyen: 'མཁྱེན',
    lha: 'ལྷ',
    klu: 'ཀླུ',
    rta: 'རྟ',
    spyi: 'སྤྱི',
    sngags: 'སྔགས',
    gnyis: 'གཉིས',
    dngos: 'དངོས',
    phyag: 'ཕྱག',
    khrims: 'ཁྲིམས',
    rlung: 'རླུང',
    zla: 'ཟླ',
    grwa: 'གྲྭ',
    dbang: 'དབང',
    "'phrul": 'འཕྲུལ',
    rdzogs: 'རྫོགས',
    mdzod: 'མཛོད',
    rnying: 'རྙིང',
    lta: 'ལྟ',
    sna: 'སྣ',
    sla: 'སླ',
    bskyed: 'བསྐྱེད',
    bsgrigs: 'བསྒྲིགས',
    "mnga'": 'མངའ',
    "sde'i": 'སྡེའི',
    "bka'": 'བཀའ',
    dbus: 'དབུས',
    "bcom ldan 'das": 'བཅོམ་ལྡན་འདས',
    'gsang ba': 'གསང་བ',
    bsnams: 'བསྣམས',
  };
  for (const [w, u] of Object.entries(cases)) assert.equal(U(w), u, w);
});

test('known ambiguous cases', () => {
  assert.equal(U('g.yag'), 'གཡག'); // prefix ga + ya
  assert.equal(U('gyag'), 'གྱག'); // ga with ya-btags
  assert.equal(U('g.yang'), 'གཡང');
  assert.equal(U('dgongs'), 'དགོངས');
  assert.equal(U('bya'), 'བྱ');
  assert.equal(U('b.ya'), 'བཡ');
  assert.equal(U("'a"), 'འ');
  assert.equal(U('a'), 'ཨ');
});

test('Sanskrit stacks and marks', () => {
  assert.equal(U('oM ma Ni pad+me hU~M/'), 'ཨོཾ་མ་ཎི་པདྨེ་ཧཱུྃ།');
  assert.equal(U('oM AH hU~M/'), 'ཨོཾ་ཨཱཿ་ཧཱུྃ།');
  assert.equal(U('badz+ra'), 'བཛྲ');
  assert.equal(U('sid+d+hi'), 'སིདྡྷི');
  assert.equal(U('paN+Di ta'), 'པཎྜི་ཏ');
  assert.equal(U('b+ho Ta'), 'བྷོ་ཊ');
  assert.equal(U('rat+na'), 'རཏྣ');
  assert.equal(U('d+harma'), 'དྷརྨ');
  assert.equal(U('hrIH'), 'ཧྲཱིཿ');
  assert.equal(U('swasti'), 'སྭསྟི');
  assert.equal(U('shrI'), 'ཤྲཱི');
  assert.equal(U('tA ra'), 'ཏཱ་ར');
  assert.equal(U('k+Sha'), 'ཀྵ');
  assert.equal(U('gh'), 'གྷ');
  assert.equal(U('g+ha'), 'གྷ');
  // NFC: the precomposed gha never appears; output uses the decomposed form
  assert.equal(U('gha'), 'གྷ');
});

test('invalid Wylie is reported, never blocked', () => {
  const bad = analyze('shs');
  assert.equal(bad.ok, false);
  assert.ok(bad.warnings.length > 0);
  assert.ok(bad.unicode.length > 0, 'still produces a best attempt');
  assert.equal(analyze('bkra').ok, true);
  assert.equal(analyze('bk').ok, false, 'an unfinished syllable warns');
  assert.equal(analyze('bkra/').ok, true);
});

test('mixed Wylie and Unicode input, and the space rule', () => {
  assert.equal(convertMixed('bkra shis/ bde legs/'), 'བཀྲ་ཤིས། བདེ་ལེགས།');
  assert.equal(convertMixed('བཀྲ་ shis'), 'བཀྲ་ཤིས');
  assert.equal(convertMixed('བཀྲ shis'), 'བཀྲ་ཤིས');
  assert.equal(convertMixed('bkra '), 'བཀྲ་');
  assert.equal(convertMixed('  bkra'), 'བཀྲ');
  assert.equal(convertMixed('bkra   shis'), 'བཀྲ་ཤིས');
  assert.equal(convertMixed('bkra shis/\nbde legs/'), 'བཀྲ་ཤིས།\nབདེ་ལེགས།');
  const verse = 'བླ་མ་དང་ལྷག་པའི་ལྷ་ལ་ཕྱག་འཚལ་ལོ། །\nའགྲོ་བ་ཀུན་ལ་བརྩེ་བའི་བདག་ཉིད་ཅན། །';
  assert.equal(convertMixed(verse), verse);
});

test('English in brackets and emoji are shown as they are', () => {
  assert.equal(convertMixed('bkra shis [Tashi Delek!] 😄'), 'བཀྲ་ཤིས Tashi Delek! 😄');
  assert.equal(convertMixed('[(Tenzin)]'), '(Tenzin)');
  assert.equal(convertMixed('legs/ ☺'), 'ལེགས། ☺');
  const t = tokenize('ka [a b] ★')[0].tokens;
  assert.deepEqual(t.map((x) => x.type), ['wy', 'sp', 'en', 'sp', 'en']);
  assert.equal(t[2].lit, 'a b');
});

test('a space between two runs of pasted Tibetan stays a space', () => {
  assert.equal(convertMixed('ཕྱི་ལོ་ ༢༠༢༦ ཟླ་ ༩'), 'ཕྱི་ལོ་ ༢༠༢༦ ཟླ་ ༩');
  assert.equal(convertMixed('ལེགས། བདེ'), 'ལེགས། བདེ');
});

test('tokenizer offsets', () => {
  const lines = tokenize('bkra shis/ བདེ་ལེགས།\nka');
  assert.equal(lines.length, 2);
  const t = lines[0].tokens;
  assert.deepEqual(
    t.map((x) => x.type),
    ['wy', 'sp', 'wy', 'sp', 'bo', 'bo'],
  );
  assert.equal(t[0].text, 'bkra');
  assert.equal(t[0].start, 0);
  assert.equal(t[0].end, 4);
  assert.equal(t[4].text, 'བདེ་');
  assert.equal(t[5].text, 'ལེགས།');
  assert.equal(lines[1].start, 21);
  const parts = convertLine(t);
  assert.equal(parts.map((p) => p.out).join(''), 'བཀྲ་ཤིས། བདེ་ལེགས།');
});

test('statistics', () => {
  const s = stats('བཀྲ་ཤིས་བདེ་ལེགས། ཨོཾ་མ་ཎི་པདྨེ་ཧཱུྃ།');
  assert.equal(s.syllables, 9);
  assert.equal(s.shad, 2);
  assert.ok(s.minutes > 0);
});


