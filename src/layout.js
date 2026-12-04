// レイアウト定義の検証と読み込み。
import { VALID_GROUP_COLORS } from "./constants.js";

const LAYOUT_NAME_PATTERN = /^[a-zA-Z0-9_-]+$/;

/** レイアウト定義の配列を検証し、不正な場合は分かりやすいエラーを投げる。 */
export function validateLayout(layout) {
  if (!Array.isArray(layout) || layout.length === 0) {
    throw new Error("レイアウトは1件以上のグループ配列で指定してください");
  }
  return layout.map((group, index) => {
    if (!group || typeof group !== "object") {
      throw new Error(`レイアウト[${index}] がオブジェクトではありません`);
    }
    if (typeof group.title !== "string" || !group.title.trim()) {
      throw new Error(`レイアウト[${index}] に title がありません`);
    }
    if (!Array.isArray(group.urlPrefixes) || group.urlPrefixes.length === 0) {
      throw new Error(`レイアウト[${index}]（${group.title}）に urlPrefixes がありません`);
    }
    if (group.color !== undefined && !VALID_GROUP_COLORS.has(group.color)) {
      throw new Error(`レイアウト[${index}]（${group.title}）の color が不正です：${group.color}`);
    }
    return {
      title: group.title,
      color: group.color ?? "grey",
      urlPrefixes: group.urlPrefixes,
      collapsed: Boolean(group.collapsed),
    };
  });
}

/** layouts/<name>.json を読み込んで検証して返す。 */
export async function loadLayoutFile(name) {
  if (typeof name !== "string" || !LAYOUT_NAME_PATTERN.test(name)) {
    throw new Error(`不正なレイアウト名です：${name}`);
  }
  const url = chrome.runtime.getURL(`layouts/${name}.json`);
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`layouts/${name}.json を読めません（HTTP ${res.status}）`);
  }
  return validateLayout(await res.json());
}
