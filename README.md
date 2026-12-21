# Terma Wylie

Tibetan script ⇄ Wylie (EWTS), for text the way people really type and paste it.

```
bkra shis bde legs/ /          →  བཀྲ་ཤིས་བདེ་ལེགས། །
byung/ [Lhasa] lha sa          →  བྱུང་། Lhasa ལྷ་ས
སྐད། Hello                     →  skad/ [Hello]      (and back again, unchanged)
```

One package for JavaScript (browsers, Node) and one for Python, with the same answers: both pass the same
test file, [`tests/cases.json`](tests/cases.json).

## Why a layer on top of an engine

Wylie to Tibetan is a solved problem for a single syllable. The EWTS engines this package is built on handle
prefixes, stacks, Sanskrit and the rest very well. Real text brings other problems:

- a space typed before a shad turns into a tsheg (`rgyal ba /` → རྒྱལ་བ་།)
- ང needs a tsheg before a shad (བྱུང་།), whether or not the typist left a space
- two shads separated by a space get a tsheg between them (`legs/ /` → ལེགས།་།)
- English in a Tibetan text is garbled going to Wylie and does not come back the same
- a box where people type Wylie also receives pasted Tibetan, English words and emoji

Terma Wylie keeps the engine and adds the rules for real text. The engine is never changed; every output is
plain Unicode (NFC).

## JavaScript

```js
import { convertMixed, toWylieMixed } from 'terma-wylie';

convertMixed("sangs rgyas la skyabs su mchi'o/ /");   // 'སངས་རྒྱས་ལ་སྐྱབས་སུ་མཆིའོ། །'
toWylieMixed('སྐད། Hello').text;                      // 'skad/ [Hello]'
```

No dependencies; ES module; TypeScript types included. For editors that show a warning under each word,
`tokenize` and `convertLine` give the text token by token, with offsets.

```
npx terma-wylie "bkra shis bde legs/"
npx terma-wylie --to-wylie "བཀྲ་ཤིས།"
```

## Python

```python
from terma_wylie import convert_mixed, to_wylie_mixed

convert_mixed('bkra shis bde legs/ /')   # 'བཀྲ་ཤིས་བདེ་ལེགས། །'
to_wylie_mixed('སྐད། Hello')            # 'skad/ [Hello]'
```

```
python -m terma_wylie "bkra shis bde legs/"
python -m terma_wylie --to-wylie "བཀྲ་ཤིས།"
```

## What the layer adds

| Rule | Input | Output |
|---|---|---|
| A space is a tsheg between syllables | `bkra shis` | བཀྲ་ཤིས |
| A space before a shad is only spacing | `rgyal ba /` | རྒྱལ་བ། |
| ང keeps a tsheg before a shad | `byung/` | བྱུང་། |
| A space after a shad stays a space | `legs/ /` | ལེགས། ། |
| `[brackets]` hold text that is not Tibetan | `[Lhasa] lha sa` | Lhasa ལྷ་ས |
| English going to Wylie goes in brackets | སྐད། Hello | `skad/ [Hello]` |
| Pasted Tibetan passes through as it is | ལེགས། བདེ | ལེགས། བདེ |
| Emoji and other symbols pass through | `legs/ ☺` | ལེགས། ☺ |
| Private-use code points are dropped | | |

Strict EWTS throughout: the converter gives what was typed and never guesses at spelling. Wylie it cannot read
still gives a best attempt, never an error, and is reported: in JavaScript by `convertLine` (per token, with
offsets), `analyze` and `toWylieMixed`; in Python by passing a list, `convert_mixed(text, warnings)`.

## Tests

JavaScript needs Node 20 or later; Python needs 3.9 or later.


```
cd js && npm test
cd python && python -m pytest
```

Every case in `tests/cases.json` gives its input, the direction, and the one right answer. To report a
conversion that is wrong, add a case: that is the most useful contribution of all (see
[CONTRIBUTING.md](CONTRIBUTING.md)).

## Credits

Terma Wylie is a layer on top of code written by others. Everyone whose code is in it, with thanks:

- **Roger Espel Llima** wrote the converter all of this grows from: Lingua::BO::Wylie in Perl, then its
  JavaScript port, which is the engine inside the JavaScript package (included unmodified, Apache-2.0).
  His 2010 code is also the root of the Python engine.
- **The Buddhist Digital Resource Center (BDRC)** wrote the Java ewts-converter (2011–2017). Its improvements
  were ported into the JavaScript engine, and the Python engine was adapted from it.
- **Esukhia** adapted it to Python as **pyewts**, the engine behind the Python package (Apache-2.0).

The standard itself is the Extended Wylie Transliteration Scheme (EWTS), defined by the Tibetan and Himalayan
Library (THL), building on the transliteration Turrell V. Wylie set out in 1959.

See [NOTICE](NOTICE) for the licence notices.

## Licence

Apache-2.0. Made by Thupten Chakrishar and the team at Terma Heritage Foundation.
