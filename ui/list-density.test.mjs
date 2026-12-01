import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
test('compact list rows use border-box heights rather than text-only shrinking', async () => {
  const css = await readFile(new URL('../style.css', import.meta.url), 'utf8');
  assert.ok(css.includes('min-height: 34px; height: auto; padding: 3px 8px;'));
  assert.ok(css.includes('min-height: 36px; padding: 6px 10px;'));
});
