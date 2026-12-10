#!/usr/bin/env python3
r"""发布树两道闸。

第一道：本次相对父提交的新增与修改文件，禁止扩展名
.md .csv .docx .xlsx .pdf .env .pem .key
命中则退出 1，逐条打印路径与原因「发布树不允许内部文档」。
删除这些文件不在新增与修改列表里，不拦截。

第二道：提交说明含 [auto-rebuild] 时，按内容判定（2026-12-10 Kevin 21:33 定）：
对每个变更文件：
  1. sitemap.xml：只允许 lastmod 行变化；<loc> 条数必须与父提交一致。
  2. 其它文件（页面、脚本、样式等）：取该文件的删除行与新增行，做归一化
     - 日期：20\d\d-\d\d-\d\d、20\d\d年\d+月\d+日 → <DATE>
     - 版本号：v/V 紧跟「数字.数字…」（如 v1.2、v1.3.0）→ <VER>
     - 页码：「第N页/頁」「page N」「p. N」中的 N，以及整行只有数字的行 → <PAGE>
     - 其它数字一律不动（不抹掉正文数字）
     归一化后，删除行与新增行的多重集合（按出现次数计数）相同 → 通过。
  3. 否则失败，打印该文件与首处差异行（归一化之后）。
  二进制文件变化、无法按行比较 → 失败（保守）。
新增或删除的文件按「全部行是新增／全部行是删除」处理。

比较用多重集合而不是普通集合：同一行出现次数不同时普通集合会丢掉次数。

只允许「同一行的日期替换」：新增或删除整行（例如某次构建想给页面加一行「更新日期」）
一律判为内容变更，构建会失败，须走人工报批。这是刻意的保守取舍，不是故障。

比较范围：
- 默认：HEAD 相对其父提交（检查已经形成的提交）
- --worktree：工作区（含已暂存和未跟踪）相对 HEAD（提交前检查）
"""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path
from collections import Counter

FORBIDDEN_SUFFIXES = (".md", ".csv", ".docx", ".xlsx", ".pdf", ".env", ".pem", ".key")
REASON = "发布树不允许内部文档"


def git(*args: str) -> str:
    out = subprocess.run(
        ["git", *args],
        check=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    return out.stdout


def name_status(base: str, head: str | None, worktree: bool) -> list[tuple[str, str]]:
    if worktree:
        raw = git("diff", "--name-status", "-M", base)
        rows = []
        for line in raw.splitlines():
            if not line.strip():
                continue
            parts = line.split("\t")
            status = parts[0]
            path = parts[-1]
            rows.append((status[0], path))
        untracked = git("ls-files", "--others", "--exclude-standard")
        for path in untracked.splitlines():
            if path.strip():
                rows.append(("A", path.strip()))
        return rows
    raw = git("diff", "--name-status", "-M", base, head or "HEAD")
    rows = []
    for line in raw.splitlines():
        if not line.strip():
            continue
        parts = line.split("\t")
        rows.append((parts[0][0], parts[-1]))
    return rows


def file_at(rev: str | None, path: str, worktree: bool) -> str | None:
    if worktree and rev == "WORKTREE":
        try:
            with open(path, "r", encoding="utf-8") as fh:
                return fh.read()
        except FileNotFoundError:
            return None
    try:
        return git("show", f"{rev}:{path}")
    except subprocess.CalledProcessError:
        return None


DATE_ISO_RE = re.compile(r"20\d\d-\d\d-\d\d")
DATE_CN_RE = re.compile(r"20\d\d年\d+月\d+日")
VERSION_RE = re.compile(r"(?<![A-Za-z0-9])[vV]\d+(?:\.\d+)+(?!\d)")
PAGE_CN_RE = re.compile(r"第\s*\d+\s*[页頁]")
PAGE_EN_RE = re.compile(r"(?i)\b(?:page|p\.)\s*\d+\b")
PURE_NUM_LINE_RE = re.compile(r"^\s*\d+\s*$")


def _mask_digits(match: re.Match) -> str:
    return re.sub(r"\d+", "<PAGE>", match.group(0))


def normalize_line(line: str) -> str:
    """日期归一化，外加保守的版本号／页码归一化。其它数字不动。"""
    s = DATE_ISO_RE.sub("<DATE>", line)
    s = DATE_CN_RE.sub("<DATE>", s)
    s = VERSION_RE.sub("<VER>", s)
    s = PAGE_CN_RE.sub(_mask_digits, s)
    s = PAGE_EN_RE.sub(_mask_digits, s)
    if PURE_NUM_LINE_RE.match(s):
        s = "<PAGE>"
    return s


def changed_lines(base: str, head: str | None, path: str, worktree: bool) -> tuple[list[str], list[str], bool]:
    """返回该文件的删除行、新增行、是否二进制。用 git diff -U0，不改磁盘。"""
    cmd = ["diff", "--no-color", "--no-ext-diff", "--no-renames", "-U0"]
    if worktree:
        cmd.append(base)
    else:
        cmd += [base, head or "HEAD"]
    cmd += ["--", path]
    raw = git(*cmd)
    deleted: list[str] = []
    added: list[str] = []
    binary = False
    for line in raw.splitlines():
        if line.startswith("Binary files ") or line.startswith("GIT binary patch"):
            binary = True
            continue
        if line.startswith("+++ ") or line.startswith("--- ") or line.startswith("diff --git "):
            continue
        if line.startswith("+"):
            added.append(line[1:])
        elif line.startswith("-"):
            deleted.append(line[1:])
    if worktree and not deleted and not added and not binary and Path(path).is_file():
        # 未跟踪的新文件不会出现在 git diff 里，按「全部行是新增」处理
        in_base = subprocess.run(
            ["git", "cat-file", "-e", f"{base}:{path}"],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        ).returncode == 0
        if not in_base:
            data = Path(path).read_bytes()
            if b"\0" in data:
                binary = True
            else:
                added = data.decode("utf-8", errors="replace").splitlines()
    return deleted, added, binary


def content_only_dates(deleted: list[str], added: list[str]) -> tuple[bool, str]:
    """归一化后比较删除行与新增行的多重集合。"""
    d = Counter(normalize_line(x) for x in deleted)
    a = Counter(normalize_line(x) for x in added)
    if d == a:
        return True, ""
    # 首处差异：按删除行出现顺序，再按新增行出现顺序
    seen: set[str] = set()
    for x in [normalize_line(y) for y in deleted] + [normalize_line(y) for y in added]:
        if x in seen:
            continue
        seen.add(x)
        if d[x] != a[x]:
            side = "删除侧" if d[x] > a[x] else "新增侧"
            shown = x.strip()[:200] or "（空行）"
            return False, f"首处差异（{side}，删除×{d[x]} 新增×{a[x]}）：{shown}"
    return False, "归一化后删除行与新增行不一致"


def loc_count(text: str | None) -> int:
    if text is None:
        return 0
    return sum(1 for line in text.splitlines() if "<loc>" in line)


def sitemap_only_lastmod(old: str | None, new: str | None) -> tuple[bool, str]:
    if old is None or new is None:
        return False, "sitemap.xml 在父提交或本次中缺失"
    old_lines = old.splitlines()
    new_lines = new.splitlines()
    if len(old_lines) != len(new_lines):
        return False, "sitemap.xml 行数变化，不只是 lastmod"
    for a, b in zip(old_lines, new_lines):
        if a == b:
            continue
        if "<lastmod>" in a and "<lastmod>" in b:
            continue
        return False, "sitemap.xml 出现非 lastmod 行变化"
    return True, ""


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--worktree", action="store_true", help="检查工作区相对 HEAD，用于提交前")
    parser.add_argument("--base", default="", help="父提交；默认 HEAD 的父提交，或 --worktree 时的 HEAD")
    parser.add_argument("--head", default="HEAD", help="本次提交")
    parser.add_argument("--message", default="", help="提交说明；默认读取本次提交说明")
    args = parser.parse_args()

    if args.worktree:
        base = args.base or "HEAD"
        head = None
    else:
        head = args.head or "HEAD"
        base = args.base or f"{head}^"

    message = args.message
    if not message and not args.worktree:
        message = git("log", "-1", "--format=%B", head)

    rows = name_status(base, head, args.worktree)
    added_or_modified = [(st, p) for st, p in rows if st in {"A", "M", "R", "C"}]

    failed = False
    print(f"比较：{'工作区 vs ' + base if args.worktree else head + ' vs ' + base}")
    print(f"提交说明：{message.strip() or '（空）'}")

    print("第一道闸：扩展名")
    hits = []
    for st, path in added_or_modified:
        lower = path.lower()
        if lower.endswith(FORBIDDEN_SUFFIXES):
            hits.append(path)
    if hits:
        failed = True
        for path in hits:
            print(f"FAIL {path} {REASON}")
    else:
        print("PASS 新增与修改文件没有禁止扩展名")

    print("第二道闸：自动提交（内容判定）")
    if "[auto-rebuild]" not in message:
        print("SKIP 提交说明不含 [auto-rebuild]，第二道闸不启用")
    else:
        auto_pass = True
        for st, path in rows:
            if path == "sitemap.xml":
                if args.worktree:
                    old = file_at(base, "sitemap.xml", False)
                    new = file_at("WORKTREE", "sitemap.xml", True)
                else:
                    old = file_at(base, "sitemap.xml", False)
                    new = file_at(head, "sitemap.xml", False)
                ok, why = sitemap_only_lastmod(old, new)
                old_n = loc_count(old)
                new_n = loc_count(new)
                print(f"sitemap <loc> 父提交 {old_n}，本次 {new_n}")
                if not ok:
                    failed, auto_pass = True, False
                    print(f"FAIL sitemap.xml {why}")
                if old_n != new_n:
                    failed, auto_pass = True, False
                    print("FAIL sitemap.xml <loc> 条数与父提交不一致")
                if ok and old_n == new_n:
                    print("PASS sitemap.xml 仅 lastmod 行变化，<loc> 条数不变")
                continue
            deleted, added, binary = changed_lines(base, head, path, args.worktree)
            if binary:
                failed, auto_pass = True, False
                print(f"FAIL {path} 二进制文件变化，无法按行做日期归一化判定")
                continue
            ok, why = content_only_dates(deleted, added)
            if ok:
                print(f"PASS {path} 归一化后删除行与新增行一致（仅日期／版本号／页码变化）")
            else:
                failed, auto_pass = True, False
                print(f"FAIL {path} 归一化后删除行与新增行不一致")
                print(f"     {why}")
        if not rows:
            print("PASS 自动重建没有文件变化")
        elif auto_pass:
            print("PASS 自动重建的全部变更均为日期类变化")

    if failed:
        print("结果：失败")
        return 1
    print("结果：通过")
    return 0


if __name__ == "__main__":
    sys.exit(main())
