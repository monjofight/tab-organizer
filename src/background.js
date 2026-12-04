// Service Worker のエントリーポイント。
import { startBridge } from "./bridge.js";

startBridge();

// ツールバーアイコンをクリックしたら organizer.html を開く（すでに開いていればフォーカスする）。
chrome.action.onClicked.addListener(async () => {
  const url = chrome.runtime.getURL("organizer.html");
  const existing = await chrome.tabs.query({ url: `${url}*` });
  if (existing.length > 0) {
    const tab = existing[0];
    await chrome.tabs.update(tab.id, { active: true });
    await chrome.windows.update(tab.windowId, { focused: true });
    return;
  }
  await chrome.tabs.create({ url });
});
