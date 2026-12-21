# Changelog

## 0.1.0

- JavaScript and Python packages with the same behaviour, checked by one shared test file (35 cases).
- Mixed text: Wylie, pasted Tibetan, `[English]` and emoji in one input.
- A space before a shad is spacing, not a tsheg; ང keeps its tsheg before a shad; a space after a shad stays.
- Tibetan to Wylie keeps English in `[brackets]` and emoji as they are, so a text comes back unchanged.
- Command line: `terma-wylie` (npm) and `python -m terma_wylie`.
- Command line: `--` ends options; an unknown option is an error.
