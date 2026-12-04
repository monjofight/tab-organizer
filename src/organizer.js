// タブ整理のオーケストレーション。window.tabOrganizer にも公開する。
import { listTabs, matchesAny, ensureInNormalWindow } from "./tabs.js";
import { putIntoGroup, orderGroupsAtTop } from "./groups.js";
import { validateLayout, loadLayoutFile } from "./layout.js";

/** 指定したレイアウトに該当するタブが最も多い通常ウィンドウを選ぶ。 */
export function pickTargetWindow(tabs, layout) {
  const counts = new Map();
  for (const tab of tabs) {
    if (tab.windowType !== "normal") continue;
    if (!layout.some((g) => matchesAny(tab.url, g.urlPrefixes))) continue;
    counts.set(tab.windowId, (counts.get(tab.windowId) ?? 0) + 1);
  }
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  return sorted[0]?.[0];
}

/**
 * 各グループへの割り当て計画を作る。
 * 複数のグループに一致するタブは、レイアウト内で先頭に書かれたグループを優先する。
 */
export function planLayout(tabs, layout) {
  const assignedTabIds = new Set();
  return layout.map((group) => {
    const matched = tabs.filter((tab) => {
      if (assignedTabIds.has(tab.id)) return false;
      if (!matchesAny(tab.url, group.urlPrefixes)) return false;
      assignedTabIds.add(tab.id);
      return true;
    });
    return { ...group, tabs: matched };
  });
}

/**
 * layout: [{ title, color, urlPrefixes: string[], collapsed? }]
 * 該当するタブを1つの通常ウィンドウに集め、グループごとにまとめる。
 * dryRun: true の場合は変更を行わず、移動計画のみ返す。
 */
export async function applyLayout(rawLayout, { dryRun = false, windowId } = {}) {
  const layout = validateLayout(rawLayout);
  const tabs = await listTabs();
  const targetWindowId = windowId ?? pickTargetWindow(tabs, layout);
  if (targetWindowId === undefined) {
    throw new Error("対象のタブが通常ウィンドウにありません");
  }

  const plan = planLayout(tabs, layout);
  if (dryRun) {
    return {
      targetWindowId,
      groups: plan.map((g) => ({
        title: g.title,
        color: g.color,
        tabs: g.tabs.map((t) => ({ id: t.id, title: t.title, url: t.url, windowType: t.windowType })),
      })),
    };
  }

  const result = [];
  const groupIds = [];
  for (const group of plan) {
    if (!group.tabs.length) continue;
    const tabIds = [];
    for (const tab of group.tabs) {
      tabIds.push(await ensureInNormalWindow(tab, targetWindowId));
    }
    groupIds.push(await putIntoGroup({ ...group, tabIds, windowId: targetWindowId }));
    result.push({ title: group.title, count: tabIds.length });
  }
  // レイアウトに書いた順でウィンドウの先頭から並べる。
  await orderGroupsAtTop(groupIds, targetWindowId);
  return { targetWindowId, result };
}

/** layouts/<name>.json を読んで applyLayout を実行する。 */
export async function applyLayoutFile(name, options) {
  const layout = await loadLayoutFile(name);
  return applyLayout(layout, options);
}

// 拡張機能のページでも service worker でも使えるよう globalThis に置く。
globalThis.tabOrganizer = { listTabs, applyLayout, applyLayoutFile };
