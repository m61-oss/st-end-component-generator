import test from 'node:test';
import assert from 'node:assert/strict';

import { resolveMultiTaskRuntimeSettings } from './multi-task-runtime.js';

const base = () => ({
  apiMode: 'custom',
  apiUrl: 'live-url',
  apiModel: 'live-model',
  taskPrompt: 'global task',
  promptSelections: { leaked: true },
  sourceContentOverrides: { leaked: 'current editor value' },
  components: [{ id: 'c1', enabled: true, content: 'latest content' }],
  componentGroups: [],
  defaultGroupEnabled: {},
  theaterComponents: [],
  theaterGroups: [],
  theaterDefaultGroupEnabled: true,
  theaterRandomScope: 'global',
  theaterRandomMode: 'off',
  theaterRandomCount: 1,
  theaterGroupedFallbackMode: 'off',
  theaterGroupedFallbackCount: 1,
  theaterGroupRandomOverrides: [],
});

const schemes = () => ({
  apiSchemes: [{ id: 'api-1', name: 'API', snapshot: { apiMode: 'custom', apiUrl: 'saved-url', apiModel: 'saved-model' } }],
  taskSchemes: [{ id: 'task-prompt-1', name: 'Task prompt', snapshot: { taskPrompt: 'saved task prompt' } }],
  presetSchemes: [{ id: 'preset-1', name: 'Preset', snapshot: { activeSourcePreset: 'Saved preset', promptSelections: { p1: true } } }],
  worldbookSchemes: [{ id: 'wb-1', name: 'WB', snapshot: { worldbookSources: ['Book'], promptSelections: { w1: true } } }],
  componentSchemes: [{ id: 'component-1', name: 'Components', snapshot: { componentEnabled: { c1: false } } }],
});

test('task runtime resolves every selected scheme and keeps current component content', () => {
  const runtime = resolveMultiTaskRuntimeSettings(base(), {
    id: 'task-1',
    apiSchemeId: 'api-1',
    taskSchemeId: 'task-prompt-1',
    presetSchemeId: 'preset-1',
    worldbookSchemeId: 'wb-1',
    componentSchemeId: 'component-1',
    injectMode: 'anchor',
    extraInstruction: 'extra',
  }, schemes());

  assert.equal(runtime.apiUrl, 'saved-url');
  assert.equal(runtime.apiModel, 'saved-model');
  assert.equal(runtime.taskPrompt, 'saved task prompt');
  assert.equal(runtime.taskSchemeId, 'task-prompt-1');
  assert.equal(runtime.activeSourcePreset, 'Saved preset');
  assert.deepEqual(runtime.worldbookDraftSources, ['Book']);
  assert.equal(runtime.components[0].enabled, false);
  assert.equal(runtime.components[0].content, 'latest content');
  assert.equal(runtime.injectMode, 'anchor');
  assert.equal(runtime.extraInstruction, 'extra');
  assert.equal(runtime.presetRuntimeMode, 'scheme');
  assert.equal(runtime.worldbookRuntimeMode, 'scheme');
  assert.equal(Object.hasOwn(runtime.promptSelections, 'leaked'), false);
  assert.equal(Object.hasOwn(runtime.sourceContentOverrides, 'leaked'), false);
});

test('each task receives API provider settings from its selected API scheme', () => {
  const sourceSchemes = schemes();
  sourceSchemes.apiSchemes = [
    { id: 'vertex-express', snapshot: { apiMode: 'custom', apiSource: 'vertexai', apiModel: 'gemini-express', apiSecretId: 'key-a', vertexaiAuthMode: 'express', vertexaiRegion: 'asia-east1', vertexaiExpressProjectId: 'project-a' } },
    { id: 'vertex-full', snapshot: { apiMode: 'custom', apiSource: 'vertexai', apiModel: 'gemini-full', apiSecretId: 'key-b', vertexaiAuthMode: 'full', vertexaiRegion: 'europe-west1', vertexaiExpressProjectId: '' } },
  ];
  const taskSettings = (apiSchemeId) => resolveMultiTaskRuntimeSettings(base(), {
    id: apiSchemeId,
    apiSchemeId,
    taskSchemeId: 'task-prompt-1',
    componentSchemeId: 'component-1',
  }, sourceSchemes);

  const express = taskSettings('vertex-express');
  const full = taskSettings('vertex-full');
  assert.deepEqual(
    [express.apiSource, express.apiModel, express.apiSecretId, express.vertexaiAuthMode, express.vertexaiRegion, express.vertexaiExpressProjectId],
    ['vertexai', 'gemini-express', 'key-a', 'express', 'asia-east1', 'project-a'],
  );
  assert.deepEqual(
    [full.apiSource, full.apiModel, full.apiSecretId, full.vertexaiAuthMode, full.vertexaiRegion, full.vertexaiExpressProjectId],
    ['vertexai', 'gemini-full', 'key-b', 'full', 'europe-west1', ''],
  );
});

test('empty preset and worldbook selections use Tavern defaults', () => {
  const runtime = resolveMultiTaskRuntimeSettings(base(), {
    id: 'task-1',
    apiSchemeId: 'api-1',
    taskSchemeId: 'task-prompt-1',
    presetSchemeId: '',
    worldbookSchemeId: '',
    componentSchemeId: 'component-1',
  }, schemes());

  assert.equal(runtime.presetRuntimeMode, 'tavern');
  assert.equal(runtime.worldbookRuntimeMode, 'tavern');
  assert.deepEqual(runtime.promptSelections, {});
  assert.deepEqual(runtime.worldbookDraftSources, []);
});

test('API, task instruction, and component schemes are required and stale ids fail before queue dispatch', () => {
  assert.throws(
    () => resolveMultiTaskRuntimeSettings(base(), { id: 'a', taskSchemeId: 'task-prompt-1', componentSchemeId: 'component-1' }, schemes()),
    (error) => error.code === 'missing-api-scheme',
  );
  assert.throws(
    () => resolveMultiTaskRuntimeSettings(base(), { id: 'a', apiSchemeId: 'api-1', taskSchemeId: 'task-prompt-1' }, schemes()),
    (error) => error.code === 'missing-component-scheme',
  );
  assert.throws(
    () => resolveMultiTaskRuntimeSettings(base(), { id: 'a', apiSchemeId: 'api-1', componentSchemeId: 'component-1' }, schemes()),
    (error) => error.code === 'missing-task-scheme',
  );
  assert.throws(
    () => resolveMultiTaskRuntimeSettings(base(), { id: 'a', apiSchemeId: 'stale', taskSchemeId: 'task-prompt-1', componentSchemeId: 'component-1' }, schemes()),
    (error) => error.code === 'unknown-api-scheme',
  );
  assert.throws(
    () => resolveMultiTaskRuntimeSettings(base(), { id: 'a', apiSchemeId: 'api-1', taskSchemeId: 'stale', componentSchemeId: 'component-1' }, schemes()),
    (error) => error.code === 'unknown-task-scheme',
  );
  assert.throws(
    () => resolveMultiTaskRuntimeSettings(base(), { id: 'a', apiSchemeId: 'api-1', taskSchemeId: 'task-prompt-1', componentSchemeId: 'component-1', presetSchemeId: 'stale' }, schemes()),
    (error) => error.code === 'unknown-preset-scheme',
  );
});

test('legacy task preset never inherits group switches from another editor scheme', () => {
  const source = base();
  source.presetGroups = { groups: [{ id: 'other', enabled: false }], prompts: {} };
  const runtime = resolveMultiTaskRuntimeSettings(source, {
    id: 'task-1', apiSchemeId: 'api-1', taskSchemeId: 'task-prompt-1', componentSchemeId: 'component-1', presetSchemeId: 'preset-1',
  }, schemes());
  assert.equal(runtime.presetGroups, undefined);
});
