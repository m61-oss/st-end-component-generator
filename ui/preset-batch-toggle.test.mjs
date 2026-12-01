import assert from 'node:assert/strict';
import test from 'node:test';
import { getPresetBatchToggle } from './preset-batch-toggle.js';

test('batch toggles all editable entries regardless of group switch and preserves locked entries', () => {
  const items = [{ key: 'a' }, { key: 'b' }, { key: 'marker', locked: true }];
  const groups = { groups: [{ id: 'off', enabled: false }] };
  const result = getPresetBatchToggle(items, item => item.key === 'a');
  assert.equal(result.enabled, true);
  assert.deepEqual(result.items.map(item => item.key), ['a', 'b']);
  assert.equal(getPresetBatchToggle(items, () => true).enabled, false);
  assert.equal(groups.groups[0].enabled, false);
});
