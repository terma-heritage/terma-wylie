# Contributing

The most useful thing you can send is a conversion that comes out wrong: open an issue at
https://github.com/terma-heritage/terma-wylie/issues with the input and what it should be, or send the case as a pull request.

1. Add a case to `tests/cases.json`: an `id`, the direction (`w2t` Wylie to Tibetan, `t2w` Tibetan to Wylie),
   `mode` `strict`, the `input`, the one right answer in `want`, and a short `note` on why.
2. Run both test suites. A new case must pass in **both** JavaScript and Python before it is merged, so the two
   packages never drift apart:

   ```
   cd js && npm test
   pip install -e './python[test]'
   cd python && python -m pytest
   ```

3. If the fix belongs in the layer, change `js/src/index.js` and `python/terma_wylie/__init__.py` together.
   If it is a fault of the EWTS engine itself, please report it to that engine's project too (links in NOTICE).

What the converter does not do: guess at spelling, or change how Tibetan is written. It follows EWTS strictly;
anything else belongs in a separate tool.

`LICENSE` and `NOTICE` are copied into `js/` and `python/` for the packages; keep the copies the same.
