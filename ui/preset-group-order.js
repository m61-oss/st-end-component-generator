export function buildPresetGroupRows(items, state) {
  const folders = new Map((state?.groups || []).map(folder => [folder.id, folder]));
  const rows = [];
  (items || []).forEach((item, index) => {
    const folder = folders.get(state?.prompts?.[item.sourceUid]?.groupId);
    const previous = rows.at(-1);
    if (folder && previous?.folder === folder) previous.members.push({ item, index });
    else rows.push({ folder, members: [{ item, index }] });
  });
  return rows;
}
