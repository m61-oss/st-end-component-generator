import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import { clearImportSelectionsForScope } from '../sources/source-selection.js';

const source = await readFile(new URL('../index.js', import.meta.url), 'utf8');

test('selecting a source discards preset drafts but preserves worldbooks and saved schemes', async () => {
  const settings = {
    activeSourcePreset: 'old', presetGroupsSource: 'old',
    presetGroups: { groups: [{ id: 'old', enabled: false }] },
    promptSelections: { 'old::预设::a': true, 'next::预设::b': true, 'book::世界书::c': false },
    importSelections: { 'old::预设::a': true, 'book::世界书::c': true },
    sourceContentOverrides: { 'old::预设::a': 'edited', 'book::世界书::c': 'keep' },
    presetSchemes: [{ id: 'saved', snapshot: { untouched: true } }],
    taskPlacementEnabled: false, taskPlacementAfterSourceId: 'old::预设::a',
    replaceLastUserMessageWithTask: true, omitOriginalUserMessages: true,
  };
  const original = structuredClone(settings);
  const defaults = { taskPlacementEnabled: true, taskPlacementAfterSourceId: 'history', replaceLastUserMessageWithTask: false, omitOriginalUserMessages: false };
  let scans = 0;
  const match = source.match(/async function changeSourcePreset\(presetName\) \{[\s\S]*?\r?\n\}/);
  assert.ok(match, 'source changes need an explicit draft reset boundary');
  let nativeGroups = null;
  const context = vm.createContext({
    settings, DEFAULT_SETTINGS: defaults, COMPONENT_SCOPE_PRESET: '预设', clearImportSelectionsForScope,
    collectPresetImportGroups: () => [{ presetGroups: nativeGroups }], targetWindow: {}, getContext: () => ({}), structuredClone,
    $t: () => ({ prop: () => {} }),
    getSourceMode: () => 'prompt', SOURCE_MODE_PROMPT: 'prompt', markSchemeDirty: () => {}, saveSettings: () => {},
    scanImportCandidates: async ({ explicitPresetName }) => {
      scans++;
      assert.equal(explicitPresetName, 'next');
      assert.deepEqual(settings.promptSelections, { 'book::世界书::c': false });
      assert.equal(settings.presetGroupsSource, 'next');
      assert.deepEqual(settings.presetGroups, nativeGroups);
    },
  });
  vm.runInContext(`${match[0]}; globalThis.change = changeSourcePreset;`, context);
  await context.change('next');
  assert.equal(scans, 1);
  assert.equal(settings.activeSourcePreset, 'next');
  assert.deepEqual(settings.importSelections, { 'book::世界书::c': true });
  assert.deepEqual(settings.sourceContentOverrides, { 'book::世界书::c': 'keep' });
  assert.deepEqual(settings.presetSchemes, original.presetSchemes);
  for (const key of Object.keys(defaults)) assert.equal(settings[key], defaults[key]);
  nativeGroups = { groups: [{ id: 'native', enabled: false }], prompts: {} };
  settings.promptSelections['next::预设::b'] = true;
  settings.presetGroups = { groups: [{ id: 'native', enabled: true }] };
  await context.change('next');
  assert.equal(scans, 2);
  assert.notEqual(settings.presetGroups, nativeGroups);
  assert.equal(settings.presetGroups.groups[0].enabled, false);
  assert.match(source, /#st-esg-source-preset[^\n]*changeSourcePreset/);
});
