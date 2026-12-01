import { captureSchemeSnapshot } from '../settings/scheme-utils.js';
import { collectPresetImportGroups } from './component-sources.js';
import { buildExternalStatusbarMessages } from '../generation/prompt-builder.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readPresetGroups, migratePresetGroupSchemes, isPresetGroupEnabled } from './preset-groups.js';
import { collectSelectedPromptSourceItems } from './source-selection.js';
const state = { groups: [{ id: 'g', name: 'Group', enabled: false, order: 0 }], prompts: { a: { groupId: 'g' } } };
test('reads groups without mutating external state', () => {
  const result = readPresetGroups({ extensions: { baibaiToolkit: { presetPromptGroups: state } } });
  assert.equal(result.groups[0].enabled, false);
  result.groups[0].enabled = true;
  assert.equal(state.groups[0].enabled, false);
});
test('migrates old schemes once with groups on and selections unchanged', () => {
  const old = { snapshot: { activeSourcePreset: 'P', promptSelections: { a: false } } };
  const result = migratePresetGroupSchemes([old], 'P', state);
  assert.equal(result[0].snapshot.presetGroups.groups[0].enabled, true);
  assert.deepEqual(result[0].snapshot.promptSelections, { a: false });
  assert.equal(migratePresetGroupSchemes(result, 'P', state)[0], result[0]);
  assert.equal(migratePresetGroupSchemes([old], 'Other', state)[0], old);
});
test('group gates locked markers and entries', () => {
  const items = [{ key: 'a', sourceUid: 'a', content: 'text' }, { key: 'b', sourceUid: 'a', markerType: 'chatHistory', locked: true }];
  assert.equal(isPresetGroupEnabled(state, items[0]), false);
  assert.equal(isPresetGroupEnabled(state, { sourceUid: 'unknown' }), true);
  assert.deepEqual(collectSelectedPromptSourceItems([{ scope: '预设', loaded: true, items, presetGroups: state }]), []);
});

test('scheme snapshots deep-copy group state', () => {
  const snapshot = captureSchemeSnapshot('preset', { activeSourcePreset: 'P', presetGroups: state });
  assert.deepEqual(snapshot.presetGroups, state);
  snapshot.presetGroups.groups[0].enabled = true;
  assert.equal(state.groups[0].enabled, false);
});
test('reads group metadata from native preset when helper omits extensions', () => {
  const native = { extensions: { baibaiToolkit: { presetPromptGroups: state } } };
  const groups = collectPresetImportGroups({
    targetWindow: { TavernHelper: { getPreset: () => ({ prompts: [{ identifier: 'a', name: 'A', content: 'text' }] }) } },
    context: { getPresetManager: () => ({ getCompletionPresetByName: () => native }) }, presetName: 'P',
  });
  assert.deepEqual(groups[0].presetGroups, state);
});
test('controlled preset sources never reintroduce disabled groups through marker fallback', async () => {
  const messages = await buildExternalStatusbarMessages({
    targetWindow: { getPreset: () => ({ prompts: [{ identifier: 'main', content: 'DISABLED_SECRET' }], prompt_order: [{ character_id: 100001, order: [{ identifier: 'main', enabled: true }] }] }) },
    context: { chat: [] }, latestMessage: {}, taskPrompt: 'task', components: [],
    promptSourceItems: [], presetSourceControlled: true,
  });
  assert.equal(messages.some(message => message.content?.includes('DISABLED_SECRET')), false);
});

test('reopening groups restores per-entry selections and leaves ungrouped entries alone', () => {
  const open = structuredClone(state);
  open.groups[0].enabled = true;
  const items = [{ key: 'a', sourceUid: 'a', content: 'A' }, { key: 'u', sourceUid: 'u', content: 'U' }];
  assert.deepEqual(collectSelectedPromptSourceItems([{ scope: '预设', loaded: true, items, presetGroups: open }], { a: false }).map(item => item.key), ['u']);
  assert.equal(readPresetGroups({}), null);
  assert.equal(migratePresetGroupSchemes([{ snapshot: { activeSourcePreset: 'P' } }], 'P', null)[0].snapshot.presetGroups, undefined);
});


