import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateBase, deriveTokens, CONTRAST_GROUPS, BASE_KEYS } from './palette.js';
import { contrast, wcagLevels } from './color.js';

const randomHex = () => '#' + Math.floor(Math.random() * 0x1000000).toString(16).padStart(6, '0');

// The app's core promise: every listed pair meets its ratio, in both modes, for any palette.
test('every contrast pair passes for generated and hand-picked palettes', () => {
  for (let i = 0; i < 500; i++) {
    // Every other run uses fully random base colours, as if picked by hand (extremes included).
    const base = i % 2 ? Object.fromEntries(BASE_KEYS.map((k) => [k, randomHex()])) : generateBase({}, {}).base;
    for (const mode of ['light', 'dark']) {
      const t = deriveTokens(base, mode);
      for (const [, pairs] of CONTRAST_GROUPS) {
        for (const { fg, bgs, kind } of pairs) {
          for (const bg of bgs) {
            const need = kind === 'ui' ? 3 : 4.5;
            const r = contrast(t[fg], t[bg]);
            assert.ok(r >= need, `${mode} ${fg} on ${bg} is ${r.toFixed(2)}:1, needs ${need} (base ${JSON.stringify(base)})`);
          }
        }
      }
    }
  }
});

test('wcagLevels splits regular and large text at the WCAG thresholds', () => {
  assert.deepEqual(wcagLevels(2.99), { regular: 'Fail', large: 'Fail' });
  assert.deepEqual(wcagLevels(3), { regular: 'Fail', large: 'AA' });
  assert.deepEqual(wcagLevels(4.5), { regular: 'AA', large: 'AAA' });
  assert.deepEqual(wcagLevels(7), { regular: 'AAA', large: 'AAA' });
});
