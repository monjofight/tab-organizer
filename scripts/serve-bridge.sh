#!/bin/bash
# 窓口ページ（bridge/）を http://127.0.0.1:47821/ で配る。Ctrl+C か kill で止める。
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
exec python3 -I -m http.server 47821 --bind 127.0.0.1 --directory "$here/bridge"
