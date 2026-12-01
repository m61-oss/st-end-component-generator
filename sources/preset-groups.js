export function readPresetGroups(preset) {
  const value = preset?.extensions?.baibaiToolkit?.presetPromptGroups;
  if (!Array.isArray(value?.groups) || !value.groups.length) return null;
  const groups = value.groups.filter(group => group?.id).map((group, index) => ({
    id: String(group.id), name: String(group.name || '未命名分组'),
    order: Number.isFinite(Number(group.order)) ? Number(group.order) : index,
    enabled: group.enabled !== false,
  })).sort((first, second) => first.order - second.order);
  const ids = new Set(groups.map(group => group.id));
  const prompts = Object.fromEntries(Object.entries(value.prompts || {})
    .filter(([, meta]) => ids.has(String(meta?.groupId)))
    .map(([id, meta]) => [id, { groupId: String(meta.groupId) }]));
  return groups.length ? { groups, prompts } : null;
}

export function migratePresetGroupSchemes(schemes, source, state) {
  return (Array.isArray(schemes) ? schemes : []).map(scheme => {
    const snapshot = scheme?.snapshot;
    if (!state || !snapshot || snapshot.activeSourcePreset !== source || snapshot.presetGroups !== undefined) return scheme;
    const presetGroups = structuredClone(state);
    presetGroups.groups.forEach(group => { group.enabled = true; });
    return { ...scheme, snapshot: { ...snapshot, presetGroups } };
  });
}

export function isPresetGroupEnabled(state, item) {
  const groupId = state?.prompts?.[item?.sourceUid]?.groupId;
  return !groupId || state.groups?.find(group => group.id === groupId)?.enabled !== false;
}
