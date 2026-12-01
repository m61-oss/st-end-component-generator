import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPresetGroupRows } from './preset-group-order.js';

test('keeps ungrouped entries before, between and after groups in source order', () => {
  const state = { groups: [{ id: 'g' }, { id: 'h' }], prompts: { b: { groupId: 'g' }, c: { groupId: 'g' }, e: { groupId: 'h' } } };
  const items = ['a', 'b', 'c', 'd', 'e', 'f'].map(sourceUid => ({ sourceUid }));
  const rows = buildPresetGroupRows(items, state);
  assert.deepEqual(rows.map(row => [row.folder?.id || '', row.members.map(member => member.index)]), [['', [0]], ['g', [1, 2]], ['', [3]], ['h', [4]], ['', [5]]]);
  assert.deepEqual(rows.flatMap(row => row.members.map(member => member.item.sourceUid)), items.map(item => item.sourceUid));
});

test('noncontiguous group members never move across ungrouped entries', () => {
  const items = ['a', 'b', 'c'].map(sourceUid => ({ sourceUid }));
  const rows = buildPresetGroupRows(items, { groups: [{ id: 'g' }], prompts: { a: { groupId: 'g' }, c: { groupId: 'g' } } });
  assert.deepEqual(rows.flatMap(row => row.members.map(member => member.item.sourceUid)), ['a', 'b', 'c']);
  assert.equal(rows.length, 3);
});
