const textOf = (value) => String(value ?? '').trim();

const DEFAULT_PROVIDER_CONFIG = {
  apiSource: 'custom',
  apiSecretId: '',
  vertexaiAuthMode: 'express',
  vertexaiRegion: 'us-central1',
  vertexaiExpressProjectId: '',
};

const SUPPORTED_API_SOURCES = ['custom', 'vertexai'];

export function applyApiProviderConfig(source = {}) {
  const requestedApiSource = textOf(source.apiSource);
  const apiSource = SUPPORTED_API_SOURCES.includes(requestedApiSource)
    ? requestedApiSource
    : DEFAULT_PROVIDER_CONFIG.apiSource;
  const vertexaiAuthMode = ['express', 'full'].includes(source.vertexaiAuthMode)
    ? source.vertexaiAuthMode
    : DEFAULT_PROVIDER_CONFIG.vertexaiAuthMode;
  return {
    apiSource,
    apiSecretId: textOf(source.apiSecretId),
    vertexaiAuthMode,
    vertexaiRegion: textOf(source.vertexaiRegion) || DEFAULT_PROVIDER_CONFIG.vertexaiRegion,
    vertexaiExpressProjectId: textOf(source.vertexaiExpressProjectId),
  };
}

export function getApiProviderServiceError(apiSource, hasChatCompletionService) {
  if (apiSource === 'custom' || hasChatCompletionService) return '';
  if (apiSource === 'vertexai') return '当前酒馆版本未提供聊天补全服务，无法使用 Vertex AI 来源。';
  return `暂不支持“${textOf(apiSource)}”聊天补全来源。`;
}

export function captureApiProviderConfig(source = {}) {
  return applyApiProviderConfig(source);
}

export function createApiProviderPayload(source = {}) {
  const config = applyApiProviderConfig(source);
  const payload = {
    chat_completion_source: config.apiSource,
  };
  if (config.apiSource !== 'vertexai' && config.apiSecretId) payload.secret_id = config.apiSecretId;
  if (config.apiSource === 'vertexai') {
    payload.vertexai_auth_mode = config.vertexaiAuthMode;
    payload.vertexai_region = config.vertexaiRegion;
    payload.vertexai_express_project_id = config.vertexaiExpressProjectId;
  }
  if (config.apiSource === 'custom') {
    payload.custom_url = textOf(source.apiUrl);
    payload.custom_include_headers = source.customIncludeHeaders || '';
    payload.custom_include_body = source.customIncludeBody || '';
    payload.custom_exclude_body = source.customExcludeBody || '';
  }
  return payload;
}
