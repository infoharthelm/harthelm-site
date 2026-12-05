#!/usr/bin/env bash
# 重建本地字体子集：内容新增生僻字后跑一次，否则会回落到系统字体。
# 依赖：pip install fonttools brotli
# 源字体（一次性下载，勿入库）：
#   https://raw.githubusercontent.com/google/fonts/main/ofl/notosanstc/NotoSansTC%5Bwght%5D.ttf
#   https://raw.githubusercontent.com/google/fonts/main/ofl/notoseriftc/NotoSerifTC%5Bwght%5D.ttf
set -euo pipefail
cd "$(dirname "$0")/.."
SRC="${1:-$HOME/AppData/Local/hermes/cache/scratch/fonts}"
OUT="assets/fonts"
mkdir -p "$OUT" "$SRC"

python3 - "$SRC" <<'PY'
import pathlib, re, string, sys
src = pathlib.Path(sys.argv[1])
root = pathlib.Path(".")
body, head = set(), set()
for p in root.rglob("*.html"):
    if "node_modules" in str(p):
        continue
    t = p.read_text(encoding="utf-8", errors="replace")
    text = re.sub(r"<script.*?</script>|<style.*?</style>", "", t, flags=re.S)
    body |= set(re.sub(r"<[^>]+>", " ", text))
    for m in re.finditer(r"<(h1|h2|h3|h4)[^>]*>(.*?)</\1>", t, re.S):
        head |= set(re.sub(r"<[^>]+>", " ", m.group(2)))
    for m in re.finditer(r"<title>(.*?)</title>", t, re.S):
        head |= set(m.group(1))
extra = set(string.printable) | set("　、。，．；：？！「」『』（）【】《》—…·～％＋")
body |= extra | head
(src / "chars-body.txt").write_text("".join(sorted(c for c in body if c.isprintable() or c == "　")), encoding="utf-8")
(src / "chars-heading.txt").write_text("".join(sorted(c for c in (head | extra) if c.isprintable() or c == "　")), encoding="utf-8")
print("正文用字", len(body), "｜标题用字", len(head))
PY

python3 -m fontTools.subset "$SRC/NotoSansTC[wght].ttf" --text-file="$SRC/chars-body.txt" \
  --flavor=woff2 --layout-features='*' --no-hinting --output-file="$OUT/NotoSansTC-var.woff2"
python3 -m fontTools.subset "$SRC/NotoSerifTC[wght].ttf" --text-file="$SRC/chars-heading.txt" \
  --flavor=woff2 --layout-features='*' --no-hinting --output-file="$OUT/NotoSerifTC-var.woff2"

ls -lh "$OUT"
