"""Terma Wylie: Tibetan script <-> Wylie (EWTS), for text as people really type and paste it.

    >>> from terma_wylie import convert_mixed, to_wylie_mixed
    >>> convert_mixed('bkra shis bde legs/ /')
    'བཀྲ་ཤིས་བདེ་ལེགས། །'
    >>> to_wylie_mixed('སྐད། Hello')
    'skad/ [Hello]'

The EWTS engine is pyewts (Apache-2.0); this package adds the layer for real text (mixed Wylie, pasted
Tibetan and [English], the space and shad rules, English kept through round trips). The JavaScript package
gives the same answers: both pass the shared tests/cases.json. See NOTICE for the work this builds on.
"""
from functools import lru_cache
from typing import List

__version__ = '0.1.0'
__all__ = ['to_tibetan', 'to_wylie', 'convert_mixed', 'to_wylie_mixed', 'mark_english', 'tokenize',
           'public_text', 'TSHEG']


@lru_cache(maxsize=1)
def _converter():
    import pyewts
    return pyewts.pyewts()


def to_tibetan(wylie: str, warnings: List[str] = None) -> str:
    """Wylie -> Tibetan, the engine alone. Pass a list as `warnings` to collect what it could not read."""
    w = [] if warnings is None else warnings
    return _converter().toUnicode(wylie, w)


def to_wylie(text: str) -> str:
    """Tibetan -> Wylie, the engine alone."""
    return _converter().toWylie(text)


import re
import unicodedata

TSHEG = '\u0f0b'
_TIB = '\u0f00-\u0fff'
_TOKEN = re.compile(r'(\[[^\]\n]*\])|([' + _TIB + r']+)|([^\S\n]+)|([^\s' + _TIB + r'\[]+|\[)')
_BO_SYL = re.compile(r'[^\u0f0b-\u0f14]+[\u0f0b-\u0f14]*|[\u0f0b-\u0f14]+')
_ENDS_SHAD = re.compile('[\u0f0d\u0f0e\u0f14]$')
_ENDS_TSHEG = re.compile('[\u0f0b\u0f0c]$')
_STARTS_PUNCT = re.compile('^[\u0f0b\u0f0c\u0f0d\u0f0e\u0f14]')
_STARTS_SHAD = re.compile('^[\u0f0d\u0f0e]')
_NGA_SHAD = re.compile('\u0f44([\u0f0d\u0f0e])')
_NO_TIBETAN = 'No Tibetan characters found!'


def _nfc(s: str) -> str:
    return unicodedata.normalize('NFC', s)


def public_text(s: str) -> str:
    """Drop private-use code points; shorten a run of yig mgo before ༅ to the usual ༄༅."""
    s = re.sub('[\ue000-\uf8ff]', '', s)
    return re.sub('\u0f04{2,}(?=\u0f05)', '\u0f04', s)


@lru_cache(maxsize=4096)
def _analyze(syllable: str):
    w: List[str] = []
    text = _nfc(_converter().toUnicode(syllable, w))
    w = [re.sub(r'^line \d+:\s*', '', x) for x in w]
    return text, tuple(x for x in w if _NO_TIBETAN not in x)


def tokenize(text: str):
    """Each line as a list of (type, text, shown): bo = Tibetan syllable, en = [English] or non-ASCII
    (emoji, ★), wy = one Wylie tsheg-bar, sp = spaces."""
    lines = []
    for raw in str(text).split('\n'):
        tokens = []
        for m in _TOKEN.finditer(raw):
            if m.group(1):
                tokens.append(('en', m.group(1), m.group(1)[1:-1]))
            elif m.group(2):
                tokens.extend(('bo', s.group(0), s.group(0)) for s in _BO_SYL.finditer(m.group(2)))
            elif m.group(3):
                tokens.append(('sp', m.group(3), m.group(3)))
            elif re.fullmatch(r'[^\x00-\x7f]+', m.group(4)):
                tokens.append(('en', m.group(4), m.group(4)))
            else:
                tokens.append(('wy', m.group(4), None))
        lines.append(tokens)
    return lines


def _convert_line(tokens, warnings: List[str]) -> str:
    out = ''
    for i, (kind, text, shown) in enumerate(tokens):
        if kind == 'sp':
            prev = tokens[i - 1] if i else None
            nxt = tokens[i + 1] if i + 1 < len(tokens) else None
            if out == '' or out[-1].isspace():
                piece = ''
            elif prev[0] == 'en' or (nxt and nxt[0] == 'en'):
                piece = text
            elif _ENDS_SHAD.search(out):
                piece = ' '
            elif prev[0] == 'bo' and nxt and nxt[0] == 'bo':
                piece = text
            elif _ENDS_TSHEG.search(out):
                piece = ''
            elif nxt and nxt[0] == 'bo' and _STARTS_PUNCT.search(nxt[1]):
                piece = ''
            elif nxt and nxt[0] == 'wy' and _STARTS_SHAD.search(_analyze(nxt[1])[0]):
                piece = ''          # a space before a shad is spacing, not a tsheg: "rgyal ba /" -> རྒྱལ་བ།
            else:
                piece = TSHEG
        elif kind == 'bo':
            piece = public_text(_nfc(text))
        elif kind == 'en':
            piece = public_text(shown)
        else:
            uni, w = _analyze(text)
            warnings.extend(f'"{text}": {x}' if not x.startswith('"') else x for x in w)
            piece = _NGA_SHAD.sub('\u0f44' + TSHEG + r'\1', public_text(uni))   # ང་ before a shad
            if _STARTS_SHAD.search(piece) and out.endswith('\u0f44'):
                piece = TSHEG + piece
        out += piece
    return out


def convert_mixed(text: str, warnings: List[str] = None) -> str:
    """Wylie, pasted Tibetan, [English] and emoji in one text -> Tibetan.

    >>> convert_mixed('bkra shis/ [Tashi] byung/')
    'བཀྲ་ཤིས། Tashi བྱུང་།'
    """
    w = [] if warnings is None else warnings
    return '\n'.join(_convert_line(line, w) for line in tokenize(text))


_LATIN = r'\x20-\x5a\x5c\x5e-\x7e\u00a0-\u024f\u2010-\u2027'
_ENGLISH_RUN = re.compile('[' + _LATIN + ']*[A-Za-z0-9][' + _LATIN + ']*')


def _bracket_english(text: str) -> str:
    def wrap(m):
        lead, body, trail = re.match(r'^(\s*)([\s\S]*?)(\s*)$', m.group(0)).groups()
        return f'{lead}[{body}]{trail}'
    return _ENGLISH_RUN.sub(wrap, text)


def mark_english(text: str) -> str:
    """Pasted Tibetan with English in it: each English run goes in [brackets]."""
    if not re.search('[' + _TIB + ']', text):
        return text
    return _bracket_english(text)


_TIBETAN_RUN = re.compile('([' + _TIB + '](?:[' + _TIB + ' \t]*[' + _TIB + '])?)')


def to_wylie_mixed(text: str) -> str:
    """Tibetan -> Wylie, keeping English in [brackets] so convert_mixed gives the same text back. Only the
    Tibetan goes through the engine; spaces, emoji and other symbols stay as they are.

    >>> to_wylie_mixed('སྐད། Hello')
    'skad/ [Hello]'
    """
    parts = re.split(r'(\[[^\]\n]*\])', _bracket_english(_nfc(text)))
    out = []
    for i, part in enumerate(parts):
        if i % 2:
            out.append(part)
            continue
        out.append(''.join(to_wylie(p) if j % 2 else p for j, p in enumerate(_TIBETAN_RUN.split(part))))
    return ''.join(out)
