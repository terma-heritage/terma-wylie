# terma-wylie

Tibetan script ⇄ Wylie (EWTS), for text the way people really type and paste it.

```python
from terma_wylie import convert_mixed, to_wylie_mixed

convert_mixed('bkra shis bde legs/ /')   # 'བཀྲ་ཤིས་བདེ་ལེགས། །'
to_wylie_mixed('སྐད། Hello')            # 'skad/ [Hello]'
```

Command line: `python -m terma_wylie "bkra shis/"`. A JavaScript package gives the same answers. The full
guide, the rules and the credits are in the [project README](https://github.com/terma-heritage/terma-wylie#readme). Apache-2.0; see NOTICE.
