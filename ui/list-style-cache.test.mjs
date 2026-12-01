import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
test('compact list styles have a fresh cache revision without changing release version', async () => {
  const source = await readFile(new URL('../index.js', import.meta.url), 'utf8');
  assert.ok(source.includes("const EXTENSION_VERSION = '0.2.9'"));
  assert.ok(source.includes("const UI_ASSET_REVISION = 'preset-list-density-20261202-v2'"));
});
