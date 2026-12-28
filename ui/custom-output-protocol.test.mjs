import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const indexSource = await readFile(new URL('../index.js', import.meta.url), 'utf8');
const styleSource = await readFile(new URL('../style.css', import.meta.url), 'utf8');
const schemeSource = await readFile(new URL('../settings/scheme-utils.js', import.meta.url), 'utf8');

test('task page exposes independent protocol mode, role, editor, and reset controls', () => {
  assert.match(indexSource, /id="st-esg-output-protocol-mode"/);
  assert.match(indexSource, /id="st-esg-output-protocol-role"/);
  assert.match(indexSource, /id="st-esg-output-protocol-text"/);
  assert.match(indexSource, /id="st-esg-reset-output-protocol"/);
  assert.match(indexSource, /data-output-protocol-mode="standard"/);
  assert.match(indexSource, /data-output-protocol-mode="anchor"/);
});

test('stores separate standard and anchor prompt text and roles', () => {
  for (const key of [
    'standardOutputProtocol',
    'standardOutputProtocolRole',
    'anchorOutputProtocol',
    'anchorOutputProtocolRole',
  ]) assert.match(indexSource, new RegExp(key));
  assert.match(indexSource, /function renderOutputProtocolEditor\(/);
});

test('generation passes the active protocol override without adding it to task schemes', () => {
  assert.match(indexSource, /outputProtocol:\s*getActiveOutputProtocolSettings\(outputMode,\s*sourceSettings\)/);
  assert.doesNotMatch(schemeSource, /standardOutputProtocol|anchorOutputProtocol/);
});

test('protocol controls use scoped task-page styling', () => {
  assert.match(styleSource, /\.st-esg-output-protocol-details/);
  assert.match(styleSource, /#st-esg-output-protocol-text/);
});

test('renders tail constraints as the final task-page disclosure with only non-duplicated notes', () => {
  assert.match(indexSource, /className = 'st-esg-card st-esg-collapsible st-esg-output-protocol-details'/);
  assert.match(indexSource, /<summary class="st-esg-collapsible-summary">尾部格式约束<\/summary>/);
  assert.match(indexSource, /st-esg-output-protocol-help">留空则不插入；此处设置不随任务方案保存。/);
  assert.doesNotMatch(indexSource, /assistant 预填充错误/);
  assert.match(indexSource, /taskPanel\.appendChild\(outputProtocolDetails\)/);
});

test('keeps other task-page descriptions scoped while retaining the concise tail note', () => {
  assert.match(indexSource, /\[data-tab-panel="task"\] > \.st-esg-card:not\(\.st-esg-output-protocol-details\) \.st-esg-card-desc/);
  assert.doesNotMatch(
    indexSource,
    /\['\[data-tab-panel="task"\] \.st-esg-card-desc',\s*'编辑发送给模型的任务指令/,
  );
});

test('does not leave a duplicate testing title inside the disclosure', () => {
  assert.doesNotMatch(indexSource, /自定义输出格式（测试）/);
});

test('fresh installs append automatically with system roles and manual generation', () => {
  const defaults = indexSource.match(/const DEFAULT_SETTINGS = \{([\s\S]*?)\n\};/)[1];
  assert.match(defaults, /standardOutputProtocolRole:\s*'system'/);
  assert.match(defaults, /anchorOutputProtocolRole:\s*'system'/);
  assert.match(defaults, /injectMode:\s*'append'/);
  assert.match(defaults, /autoInject:\s*true/);
  assert.match(defaults, /mode:\s*'manual'/);
  assert.match(defaults, /rollbackBeforeGeneration:\s*false/);
  assert.ok(!indexSource.includes("OutputProtocolRole = 'assistant'"));
});

test('reset restores only protocol text and preserves the selected role', () => {
  const handler = indexSource.match(/\$t\('#st-esg-reset-output-protocol'\)\.on\('click',[\s\S]*?\n  \}\);/)?.[0] || '';
  assert.match(handler, /settings\[keys\.text\] = DEFAULT_SETTINGS\[keys\.text\]/);
  assert.doesNotMatch(handler, /settings\[keys\.role\]\s*=/);
});
