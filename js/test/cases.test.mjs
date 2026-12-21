// The shared cases (../../tests/cases.json): the JavaScript and Python packages must give the same answer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { convertMixed, toWylieMixed } from '../src/index.js';

const { cases } = JSON.parse(readFileSync(new URL('../../tests/cases.json', import.meta.url), 'utf8'));

for (const c of cases) {
  test(`case ${c.id}: ${c.input}`, () => {
    const got = c.dir === 'w2t' ? convertMixed(c.input) : toWylieMixed(c.input).text;
    assert.equal(got, c.want);
  });
}
