import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const indexSource = await readFile(new URL('../index.js', import.meta.url), 'utf8');

test('fetching a new endpoint selects its first returned model', () => {
  const fetchModels = indexSource.match(/async function fetchApiModels\(\)[\s\S]*?\n\}/)?.[0] || '';
  assert.match(fetchModels, /settings\.apiModelOptions = models;\s*settings\.apiModel = models\[0\];/s);
  assert.doesNotMatch(fetchModels, /if \(!textOf\(settings\.apiModel\)\) settings\.apiModel = models\[0\]/);
});

test('the model picker and manual input occupy one slot instead of appearing together', () => {
  assert.match(indexSource, /picker\.val\(usingManualModel \? '__manual__' : \(currentModel \|\| options\[0\]\)\);\s*picker\.toggle\(!usingManualModel\);\s*input\.toggle\(usingManualModel\);/s);
  const handler = indexSource.match(/\$t\('#st-esg-api-model-picker'\)\.on\('change',[\s\S]*?\n\s*\}\);/)?.[0] || '';
  assert.match(handler, /if \(selected === '__manual__'\) \{\s*\$\(this\)\.hide\(\);\s*\$t\('#st-esg-api-model'\)\.show\(\)\.trigger\('focus'\);/s);
});

test('Vertex AI keeps the manual model field visible without exposing custom model controls', () => {
  const renderApiModeUi = indexSource.match(/function renderApiModeUi\(\)[\s\S]*?\n\}/)?.[0] || '';
  assert.match(indexSource, /apiModelLabel\?\.classList\.add\('st-esg-api-model-field'\)/);
  assert.match(indexSource, /#st-esg-fetch-models[\s\S]*?classList\.add\('st-esg-api-custom-fields'\)/);
  assert.match(renderApiModeUi, /st-esg-api-custom-fields[\s\S]*?source\.apiSource !== 'custom'/);
  assert.match(renderApiModeUi, /st-esg-api-model-field[\s\S]*?mode !== 'custom' \|\| \(source\.apiSource !== 'custom' && source\.apiSource !== 'vertexai'\)/);
});

test('Vertex AI settings do not render or require selecting a Tavern secret', () => {
  assert.doesNotMatch(indexSource, /id="st-esg-api-secret-id"/);
  assert.doesNotMatch(indexSource, /refreshVertexSecretOptions/);
  assert.doesNotMatch(indexSource, /Vertex AI 酒馆密钥/);
});
