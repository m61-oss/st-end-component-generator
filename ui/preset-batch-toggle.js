export function getPresetBatchToggle(items, isEnabled) {
  const editable = (items || []).filter(item => item?.key && !item.locked);
  return { items: editable, enabled: !editable.length || !editable.every(isEnabled) };
}
