#!/usr/bin/env node
// terma-wylie "bkra shis bde legs/"        Wylie (or mixed text) -> Tibetan
// terma-wylie --to-wylie "བཀྲ་ཤིས།"         Tibetan -> Wylie
// echo "bkra shis" | terma-wylie           reads standard input when no text is given
// terma-wylie -- -text                     everything after -- is text
import { convertMixed, toWylieMixed } from '../src/index.js';

const USAGE = 'usage: terma-wylie [--to-wylie] [--] [text]   (reads standard input when no text is given)';
let toWylie = false;
const words = [];
let rest = false;
for (const a of process.argv.slice(2)) {
  if (rest || a === '-' || !a.startsWith('-')) words.push(a);
  else if (a === '--') rest = true;
  else if (a === '--to-wylie' || a === '-w') toWylie = true;
  else if (a === '--help' || a === '-h') { console.log(USAGE); process.exit(0); }
  else { console.error(`terma-wylie: unknown option ${a}\n${USAGE}`); process.exit(2); }
}

function run(text) {
  if (toWylie) {
    const r = toWylieMixed(text);
    for (const w of r.warnings) console.error(`warning: ${w}`);
    return r.text;
  }
  return convertMixed(text);
}

if (words.length) {
  console.log(run(words.join(' ')));
} else {
  let input = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (d) => (input += d));
  process.stdin.on('end', () => process.stdout.write(run(input.replace(/\n$/, '')) + '\n'));
}
