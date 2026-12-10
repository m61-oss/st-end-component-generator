import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(new URL('../index.js', import.meta.url), 'utf8');

test('undo injection has an independent disabled-by-default Quick Reply toggle and action', () => {
  const settings = source.slice(source.indexOf('const DEFAULT_SETTINGS'), source.indexOf('function getQuickReplyApi'));
  const entries = source.slice(source.indexOf('function getQuickReplyShortcutEntries'), source.indexOf('function updateQuickReplyShortcutActions'));
  const actions = source.slice(source.indexOf('function updateQuickReplyShortcutActions'), source.indexOf('async function syncQuickReplyShortcuts'));
  const settingsUi = source.slice(source.indexOf('shortcutDetails.innerHTML ='), source.indexOf('runtimePanel.appendChild(shortcutDetails)'));
  assert.match(settings, /qrUndoEnabled:\s*false/);
  assert.match(entries, /enabled:\s*settings\.qrUndoEnabled,[\s\S]*?label:\s*'撤回注入'[\s\S]*?action:\s*'undo'/);
  assert.match(actions, /undo:\s*\(\)\s*=>\s*settings\.generationMode\s*===\s*'multi'\s*\?\s*undoMultiTaskInjections\(\)\s*:\s*undoLatestInjection\(\)/);
  assert.match(settingsUi, /id="st-esg-qr-undo-enabled"[^>]*type="checkbox"\s*\/><span>QR 栏显示“撤回注入”<\/span>/);
  assert.match(settings, /qrUndoEnabled:\s*false/);
  assert.match(source, /settings\.qrUndoEnabled\s*=\s*Boolean\(settings\.qrUndoEnabled\)/);
  assert.match(source, /!\(settings\.qrGenerateEnabled\s*\|\|\s*settings\.qrInjectEnabled\s*\|\|\s*settings\.qrUndoEnabled\)/);
  assert.match(source, /#st-esg-qr-undo-enabled/);
});
