import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('preset folders use separated cards without restyling other component folders', async () => {
  const style = await readFile(new URL('../style.css', import.meta.url), 'utf8');
  const source = await readFile(new URL('../index.js', import.meta.url), 'utf8');
  assert.match(source, /st-esg-component-folder st-esg-preset-folder/);
  assert.match(style, /.st-esg-preset-folder\s*\{[^}]*margin: 12px 0[^}]*border: 1px solid[^}]*border-radius: 12px/s);
  assert.match(style, /.st-esg-preset-folder > .st-esg-component-folder-head\s*\{[^}]*min-height: 56px[^}]*font-size: 15px/s);
  assert.match(style, /.st-esg-preset-folder > .st-esg-component-folder-body\s*\{[^}]*padding: 8px 12px 12px/s);
});

test('folders default closed and expansion state lives only in page memory', async () => {
  const source = await readFile(new URL('../index.js', import.meta.url), 'utf8');
  assert.ok(source.includes('const expandedPresetGroups = new Set();'));
  assert.ok(source.includes("expandedPresetGroups.has(folderStateKey) ? 'open' : ''"));
  assert.ok(source.includes('expandedPresetGroups.add(this.dataset.presetFolderId)'));
  assert.ok(source.includes('expandedPresetGroups.delete(this.dataset.presetFolderId)'));
  assert.equal(source.includes('settings.expandedPresetGroups'), false);
});
