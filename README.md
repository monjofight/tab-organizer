# Tab Organizer

URL プレフィックスのルール（レイアウト JSON）に従って、開いている Chrome タブを自動でタブグループに整理するローカル専用 Chrome 拡張機能です。

ブラウザのツールバーアイコンからの手動実行だけでなく、**Claude Code / AI エージェント + Chrome DevTools MCP** からローカルブリッジ経由でタブグループの作成・リネーム・一覧取得を行えます。

## 主な機能

- **ルールベースの自動グループ化**: URL プレフィックスごとにタブを1つの通常ウィンドウへ集約し、指定した名前・色・開閉状態でタブグループ化
- **並び順の維持**: レイアウト JSON に記述した順番でウィンドウ先頭（固定タブのすぐ後ろ）にグループを配置
- **下見（Dry Run）**: 適用前にどのタブがどのグループに入るかを確認可能
- **PWA ウィンドウ対応**: アプリウィンドウのタブは通常ウィンドウで開き直してから元タブを閉じてグループ化
- **ローカルブリッジ API**: `http://127.0.0.1:47821` からのメッセージのみを受け付け、Chrome DevTools MCP（`--categoryExtensions` 不要）から安全に操作可能

## インストール（ローカル読み込み）

1. Chrome で `chrome://extensions` を開く
2. 右上の **デベロッパー モード** をオンにする
3. **パッケージ化されていない拡張機能を読み込む** からこのリポジトリのフォルダを選択する

## 使い方

### 1. ブラウザから手動で使う

1. Chrome ツールバーの **Tab Organizer** アイコンをクリック（`organizer.html` が開きます）
2. レイアウト名（初期値は `example`）を入力して **下見を更新**
3. 内容を確認して **タブグループを適用** をクリック

URL クエリ `?layout=<レイアウト名>` で直接開くこともできます。

### 2. AI エージェント（Chrome DevTools MCP）から使う

1. ローカルブリッジを起動する：
   ```bash
   ./scripts/serve-bridge.sh
   ```
2. Chrome DevTools MCP で `http://127.0.0.1:47821/` を開く
3. `evaluate_script` で拡張機能へメッセージを送る（`<EXTENSION_ID>` は `chrome://extensions` に表示される ID）：
   ```js
   async () => chrome.runtime.sendMessage("<EXTENSION_ID>", {
     action: "applyLayoutFile", // ping / listTabs / listGroups / renameGroup / applyLayout / applyLayoutFile
     args: { name: "example", options: { dryRun: true } }, // 本番実行時は dryRun を外す
   })
   ```
4. 完了したらブリッジページを閉じ、サーバーを停止する

## レイアウト定義（`layouts/*.json`）

`layouts/example.json` を参考に、自分の用途に合わせた JSON を `layouts/<名前>.json` として配置します。  
`layouts/example.json` 以外の `layouts/*.json` は `.gitignore` 対象のため、業務 URL や案件名を含めても Git にはコミットされません。

```json
[
  {
    "title": "Dev",
    "color": "blue",
    "urlPrefixes": [
      "https://github.com",
      "https://developer.mozilla.org"
    ],
    "collapsed": false
  }
]
```

使用できる `color`: `grey` / `blue` / `red` / `yellow` / `green` / `pink` / `purple` / `cyan` / `orange`

## 構成

```text
├── manifest.json          # MV3 マニフェスト（permissions: tabs, tabGroups）
├── organizer.html         # 下見・実行 UI
├── icons/                 # 拡張機能アイコン（SVG + 16/32/48/128 PNG）
├── layouts/
│   └── example.json       # レイアウト定義サンプル
├── bridge/
│   └── index.html         # ローカルブリッジ窓口ページ
├── scripts/
│   └── serve-bridge.sh    # 127.0.0.1:47821 で窓口ページを配信
├── src/
│   ├── background.js      # Service Worker（ブリッジ起動・アイコンクリック処理）
│   ├── bridge.js          # 外部メッセージ受信・オリジン検証・ディスパッチ
│   ├── constants.js       # 共有定数（色定義・ブリッジオリジン）
│   ├── groups.js          # タブグループ作成・更新・並び替え
│   ├── layout.js          # レイアウト JSON の検証・読み込み
│   ├── organizer.js       # 割り当て計画・適用オーケストレーション
│   ├── tabs.js            # タブ一覧取得・URL マッチ・通常ウィンドウ移動
│   └── ui.js              # organizer.html の画面制御
└── tests/
    └── organizer.test.js  # Node 標準テスト（依存なし）
```

## テスト

Node.js（v20+）があれば依存パッケージなしで実行できます：

```bash
npm test
```

## 設計上の注意

- **タブの一括休止（`chrome.tabs.discard`）は意図的に実装していません**。Chrome DevTools MCP 接続中に複数タブを一括休止すると Chrome が不安定になることがあるため、休止は Chrome 標準のメモリセーバーに任せています。
- **保存済み（閉じた）タブグループ** は Chrome Extensions API では操作できません。
- 拡張機能は `http://127.0.0.1:47821` からの外部メッセージのみ受け付けます。

## License

MIT
