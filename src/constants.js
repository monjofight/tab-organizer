// 拡張機能全体で共有する定数。

export const BRIDGE_ORIGIN = "http://127.0.0.1:47821";
export const DEFAULT_LAYOUT_NAME = "example";

/** Chrome Tab Groups API が受け付ける色と表示用カラーコードの対応表。 */
export const GROUP_COLORS = Object.freeze({
  grey: "#5f6368",
  blue: "#1a73e8",
  red: "#d93025",
  yellow: "#f9ab00",
  green: "#188038",
  pink: "#d01884",
  purple: "#9334e6",
  cyan: "#007b83",
  orange: "#fa903e",
});

export const VALID_GROUP_COLORS = new Set(Object.keys(GROUP_COLORS));
