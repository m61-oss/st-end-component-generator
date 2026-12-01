import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
test('primary navigation wraps and fills available width at every viewport size', async () => {
  const css = await readFile(new URL('../style.css', import.meta.url), 'utf8');
  assert.ok(css.includes('flex: 1 1 auto;'));
  assert.equal(css.includes('flex: 1 1 calc(25% - 4px)'), false);
  assert.ok(css.includes('flex-wrap: wrap;'));
  assert.ok(css.includes('min-width: min-content;'));
  assert.equal(/\.st-esg-tabs\s*\{[^}]*overflow-x:\s*auto/s.test(css), false);
});
