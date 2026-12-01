import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
test('primary navigation stays on one row with content-weighted fluid columns', async () => {
  const css = await readFile(new URL('../style.css', import.meta.url), 'utf8');
  assert.ok(css.includes('grid-template-columns: 2fr 4fr 2fr 3fr 4fr 3fr 4fr;'));
  assert.ok(css.includes('font-size: clamp(9px, 3.2cqw, 12px);'));
  assert.ok(css.includes('container-type: inline-size;'));
  const blocks = css.match(/\.st-esg-tabs\s*\{[^}]*\}/g) || [];
  assert.ok(blocks.length > 0);
  assert.equal(blocks.some(block => /flex-wrap: wrap|overflow-x: auto/.test(block)), false);
});
