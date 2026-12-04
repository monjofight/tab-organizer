// タブとウィンドウの読み取り・移動。タブグループには触れない。

/** すべてのタブを、ウィンドウの種類つきで返す。 */
export async function listTabs() {
  const windows = await chrome.windows.getAll({ populate: true });
  return windows.flatMap((win) =>
    (win.tabs ?? []).map((tab) => ({
      id: tab.id,
      windowId: win.id,
      windowType: win.type,
      index: tab.index,
      groupId: tab.groupId,
      discarded: tab.discarded, // メモリセーバーで休止中か
      pinned: tab.pinned,
      title: tab.title ?? "",
      url: tab.url ?? "",
    })),
  );
}

/** タブの URL が、いずれかの接頭辞で始まるか。 */
export function matchesAny(url, prefixes) {
  if (typeof url !== "string" || !Array.isArray(prefixes)) return false;
  return prefixes.some((prefix) => typeof prefix === "string" && prefix.length > 0 && url.startsWith(prefix));
}

/**
 * タブを通常ウィンドウに置く。
 * アプリのウィンドウ（PWA）のタブは API で移動できないため、
 * 同じ URL を通常ウィンドウで開き直してから元のタブを閉じる。
 * 戻り値は、通常ウィンドウ側のタブ ID。
 */
export async function ensureInNormalWindow(tab, targetWindowId) {
  if (tab.windowType === "normal") return tab.id;
  const reopened = await chrome.tabs.create({
    windowId: targetWindowId,
    url: tab.url,
    active: false,
  });
  await chrome.tabs.remove(tab.id);
  return reopened.id;
}
