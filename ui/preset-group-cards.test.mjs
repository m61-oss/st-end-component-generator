import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('preset folders use separated cards without restyling other component folders', async () => {
  const style = await readFile(new URL('../style.css', import.meta.url), 'utf8');
  const source = await readFile(new URL('../index.js', import.meta.url), 'utf8');
  assert.match(source, /st-esg-component-folder st-esg-preset-folder/);
  assert.match(style, /.st-esg-preset-folder\s*\{[^}]*margin: (?:8|10)px 0[^}]*border: 1px solid[^}]*border-radius: 8px/s);
  assert.match(style, /.st-esg-preset-folder > .st-esg-component-folder-head\s*\{[^}]*min-height: 36px[^}]*font-size: 12px/s);
  assert.match(style, /.st-esg-preset-folder > .st-esg-component-folder-body\s*\{[^}]*padding: 2px 6px 6px/s);
});

test('folders default closed and expansion state lives only in page memory', async () => {
  const source = await readFile(new URL('../index.js', import.meta.url), 'utf8');
  assert.ok(source.includes('const expandedPresetGroups = new Set();'));
  assert.ok(source.includes("expandedPresetGroups.has(folderStateKey) ? 'open' : ''"));
  assert.ok(source.includes('expandedPresetGroups.add(this.dataset.presetFolderId)'));
  assert.ok(source.includes('expandedPresetGroups.delete(this.dataset.presetFolderId)'));
  assert.equal(source.includes('settings.expandedPresetGroups'), false);
});

test('preset source title is a static heading and group boundaries separate outside entries', async () => {
  const source = await readFile(new URL('../index.js', import.meta.url), 'utf8');
  const style = await readFile(new URL('../style.css', import.meta.url), 'utf8');
  assert.ok(source.includes('<section class="st-esg-preset-source"'));
  assert.ok(source.includes('<header class="st-esg-preset-source-head">'));
  assert.ok(style.includes('.st-esg-preset-folder + .st-esg-import-item'));
  assert.ok(style.includes('.st-esg-import-item + .st-esg-preset-folder'));
});
