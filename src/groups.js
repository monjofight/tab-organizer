// タブグループの作成・更新・並び替え。
import { VALID_GROUP_COLORS } from "./constants.js";

/**
 * 同じ名前のグループが対象ウィンドウにあればそこへ追加し、なければ作成する。
 * tabIds は通常ウィンドウのタブであること。別ウィンドウのタブは対象ウィンドウへ移動する。
 */
export async function putIntoGroup({ tabIds, title, color, collapsed, windowId }) {
  if (!Array.isArray(tabIds) || tabIds.length === 0) {
    throw new Error("グループ化するタブが指定されていません");
  }
  const existing = await chrome.tabGroups.query({ windowId, title });
  const groupId = existing.length
    ? await chrome.tabs.group({ tabIds, groupId: existing[0].id })
    : await chrome.tabs.group({ tabIds, createProperties: { windowId } });

  const updateProps = { title, collapsed: Boolean(collapsed) };
  if (color && VALID_GROUP_COLORS.has(color)) {
    updateProps.color = color;
  }
  await chrome.tabGroups.update(groupId, updateProps);
  return groupId;
}

/** 開いているグループを、ウィンドウとタブ数つきで返す。保存済み（閉じた）グループは API で取得できない。 */
export async function listGroups() {
  const groups = await chrome.tabGroups.query({});
  return Promise.all(
    groups.map(async (g) => ({
      id: g.id,
      windowId: g.windowId,
      title: g.title,
      color: g.color,
      collapsed: g.collapsed,
      tabCount: (await chrome.tabs.query({ groupId: g.id })).length,
    })),
  );
}

/** グループの名前を変更する。 */
export async function renameGroup(groupId, title) {
  if (typeof groupId !== "number") throw new Error("groupId は数値で指定してください");
  if (typeof title !== "string") throw new Error("title は文字列で指定してください");
  await chrome.tabGroups.update(groupId, { title });
  return chrome.tabGroups.get(groupId);
}

/**
 * グループを、渡した順番でウィンドウの先頭（固定タブのすぐ後ろ）に並べる。
 * 後ろのグループから順に先頭へ移すと、最終的に渡した順で並ぶ。
 */
export async function orderGroupsAtTop(groupIds, windowId) {
  if (!groupIds.length) return;
  const pinned = await chrome.tabs.query({ windowId, pinned: true });
  for (const groupId of [...groupIds].reverse()) {
    await chrome.tabGroups.move(groupId, { windowId, index: pinned.length });
  }
}
