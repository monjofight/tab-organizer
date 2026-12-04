// organizer.html の画面制御。下見を表示し、「実行」でレイアウトを適用する。
// URL の ?layout=<name> または入力欄でレイアウトを選べる（既定は example）。
import { DEFAULT_LAYOUT_NAME, GROUP_COLORS } from "./constants.js";
import { applyLayoutFile } from "./organizer.js";

const $ = (id) => document.getElementById(id);

function getInitialLayoutName() {
  return new URLSearchParams(location.search).get("layout")?.trim() || DEFAULT_LAYOUT_NAME;
}

function renderPreview({ groups }) {
  const root = $("preview");
  root.replaceChildren(
    ...groups.map((group) => {
      const box = document.createElement("div");
      box.className = "group";
      box.style.borderLeftColor = GROUP_COLORS[group.color] ?? "#999";

      const heading = document.createElement("h2");
      heading.textContent = `${group.title}（${group.tabs.length}）`;
      box.append(heading);

      if (!group.tabs.length) {
        const none = document.createElement("div");
        none.className = "empty";
        none.textContent = "該当するタブなし";
        box.append(none);
        return box;
      }

      const list = document.createElement("ul");
      for (const tab of group.tabs) {
        const item = document.createElement("li");
        item.textContent = tab.title || tab.url;
        if (tab.windowType !== "normal") {
          const note = document.createElement("span");
          note.className = "app";
          note.textContent = "（アプリのウィンドウ → 通常タブで開き直します）";
          item.append(" ", note);
        }
        list.append(item);
      }
      box.append(list);
      return box;
    }),
  );
}

async function showPreview(layoutName) {
  $("run").disabled = true;
  $("status").textContent = "";
  $("preview").textContent = "読み込み中…";
  try {
    renderPreview(await applyLayoutFile(layoutName, { dryRun: true }));
    $("run").disabled = false;
  } catch (error) {
    $("preview").textContent = `下見に失敗しました：${error.message}`;
  }
}

async function run() {
  const layoutName = $("layout-input").value.trim() || DEFAULT_LAYOUT_NAME;
  $("run").disabled = true;
  $("status").textContent = "実行中…";
  try {
    const { result } = await applyLayoutFile(layoutName);
    const summary = result.length
      ? result.map((r) => `${r.title} ${r.count}個`).join("、")
      : "対象のタブがありませんでした";
    $("status").textContent = `完了：${summary}`;
  } catch (error) {
    $("status").textContent = `失敗しました：${error.message}`;
    $("run").disabled = false;
  }
}

const initialLayout = getInitialLayoutName();
$("layout-input").value = initialLayout;

$("layout-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("layout-input").value.trim() || DEFAULT_LAYOUT_NAME;
  const nextUrl = new URL(location.href);
  nextUrl.searchParams.set("layout", name);
  history.replaceState(null, "", nextUrl);
  showPreview(name);
});

$("run").addEventListener("click", run);
showPreview(initialLayout);
