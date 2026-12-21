# terma-wylie

Tibetan script ⇄ Wylie (EWTS), for text the way people really type and paste it.

```js
import { convertMixed, toWylieMixed } from 'terma-wylie';

convertMixed('bkra shis bde legs/ /');   // 'བཀྲ་ཤིས་བདེ་ལེགས། །'
toWylieMixed('སྐད། Hello').text;         // 'skad/ [Hello]'
```

No dependencies, ES module, TypeScript types. Command line: `npx terma-wylie "bkra shis/"`.
A Python package gives the same answers. The full guide, the rules and the credits are in the [project
README](https://github.com/terma-heritage/terma-wylie#readme). Apache-2.0; see NOTICE.
