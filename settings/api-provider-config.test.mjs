import test from 'node:test';
import assert from 'node:assert/strict';
import { applyApiProviderConfig, captureApiProviderConfig, createApiProviderPayload, getApiProviderServiceError } from './api-provider-config.js';

test('legacy API scheme defaults to custom OpenAI compatible source', () => {
  assert.deepEqual(applyApiProviderConfig({}), {
    apiSource: 'custom',
    apiSecretId: '',
    vertexaiAuthMode: 'express',
    vertexaiRegion: 'us-central1',
    vertexaiExpressProjectId: '',
  });
});

test('unknown provider values fall back to custom OpenAI compatible source', () => {
  assert.equal(applyApiProviderConfig({ apiSource: 'unknown' }).apiSource, 'custom');
});

test('non-custom sources require SillyTavern chat completion service', () => {
  assert.equal(getApiProviderServiceError('vertexai', false), '当前酒馆版本未提供聊天补全服务，无法使用 Vertex AI 来源。');
  assert.equal(getApiProviderServiceError('vertexai', true), '');
  assert.equal(getApiProviderServiceError('custom', false), '');
});

test('API scheme captures provider-specific Vertex AI settings', () => {
  assert.deepEqual(captureApiProviderConfig({
    apiSource: 'vertexai',
    apiSecretId: 'secret-ref',
    vertexaiAuthMode: 'express',
    vertexaiRegion: 'europe-west1',
    vertexaiExpressProjectId: 'project-123',
  }), {
    apiSource: 'vertexai',
    apiSecretId: 'secret-ref',
    vertexaiAuthMode: 'express',
    vertexaiRegion: 'europe-west1',
    vertexaiExpressProjectId: 'project-123',
  });
});

test('Vertex AI request payload uses the selected scheme settings', () => {
  assert.deepEqual(createApiProviderPayload({
    apiSource: 'vertexai',
    apiSecretId: 'vertex-key',
    vertexaiAuthMode: 'express',
    vertexaiRegion: 'asia-east1',
    vertexaiExpressProjectId: 'vertex-project',
  }), {
    chat_completion_source: 'vertexai',
    vertexai_auth_mode: 'express',
    vertexai_region: 'asia-east1',
    vertexai_express_project_id: 'vertex-project',
  });
});

test('Vertex AI payload does not depend on current global provider settings', () => {
  assert.deepEqual(createApiProviderPayload({
    apiSource: 'vertexai',
    vertexaiAuthMode: 'full',
    vertexaiRegion: 'us-west1',
    apiSecretId: 'service-account-secret',
  }, {
    vertexaiAuthMode: 'express',
    vertexaiRegion: 'global',
    vertexaiExpressProjectId: 'another-project',
  }), {
    chat_completion_source: 'vertexai',
    vertexai_auth_mode: 'full',
    vertexai_region: 'us-west1',
    vertexai_express_project_id: '',
  });
});

test('Vertex AI always uses the active Tavern key rather than a scheme-selected secret', () => {
  assert.equal('secret_id' in createApiProviderPayload({
    apiSource: 'vertexai',
    apiSecretId: 'inactive-key',
    vertexaiAuthMode: 'express',
  }), false);
});

test('custom OpenAI compatible payload retains custom request fields', () => {
  assert.deepEqual(createApiProviderPayload({
    apiSource: 'custom',
    apiSecretId: 'custom-secret',
    apiUrl: 'https://api.example.test/v1/chat/completions',
    customIncludeHeaders: 'X-Test: yes',
    customIncludeBody: 'top_p: 0.8',
    customExcludeBody: 'metadata',
  }), {
    chat_completion_source: 'custom',
    secret_id: 'custom-secret',
    custom_url: 'https://api.example.test/v1/chat/completions',
    custom_include_headers: 'X-Test: yes',
    custom_include_body: 'top_p: 0.8',
    custom_exclude_body: 'metadata',
  });
});
