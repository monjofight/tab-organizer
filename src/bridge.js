// localhost の窓口ページから chrome.runtime.sendMessage で呼べるブリッジ。
// manifest の externally_connectable で localhost に絞ったうえで、
// 窓口ページ（scripts/serve-bridge.sh が配信）のオリジンからのみ受け付ける。
import { BRIDGE_ORIGIN } from "./constants.js";
import { listTabs } from "./tabs.js";
import { applyLayout, applyLayoutFile } from "./organizer.js";
import { listGroups, renameGroup } from "./groups.js";

export { BRIDGE_ORIGIN };

const ACTIONS = {
  ping: () => ({ status: "ok" }),
  listTabs: () => listTabs(),
  listGroups: () => listGroups(),
  renameGroup: ({ groupId, title }) => renameGroup(groupId, title),
  applyLayout: ({ layout, options }) => applyLayout(layout, options),
  applyLayoutFile: ({ name, options }) => applyLayoutFile(name, options),
};

export async function handleBridgeMessage(message, sender, actions = ACTIONS) {
  if (sender?.origin !== BRIDGE_ORIGIN) {
    throw new Error(`受け付けない送り元です：${sender?.origin}`);
  }
  const action = actions[message?.action];
  if (!action) {
    throw new Error(`知らない操作です：${message?.action}`);
  }
  return action(message.args ?? {}, sender);
}

export function startBridge() {
  chrome.runtime.onMessageExternal.addListener((message, sender, sendResponse) => {
    handleBridgeMessage(message, sender)
      .then((result) => sendResponse({ ok: true, result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true; // 非同期で応答を返す
  });
}
