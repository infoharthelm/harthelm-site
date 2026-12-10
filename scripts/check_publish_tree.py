#!/usr/bin/env python3
"""发布树两道闸。

第一道：本次相对父提交的新增与修改文件，禁止扩展名
.md .csv .docx .xlsx .pdf .env .pem .key
命中则退出 1，逐条打印路径与原因「发布树不允许内部文档」。
删除这些文件不在新增与修改列表里，不拦截。

第二道：提交说明含 [auto-rebuild] 时，
只允许改 sitemap.xml 与 dist/ 下的文件；
sitemap.xml 只允许 lastmod 行变化；
<loc> 条数必须与父提交一致。
否则退出 1。

比较范围：
- 默认：HEAD 相对其父提交（检查已经形成的提交）
- --worktree：工作区（含已暂存和未跟踪）相对 HEAD（提交前检查）
"""

from __future__ import annotations

import argparse
import subprocess
import sys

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

    print("第二道闸：自动提交")
    if "[auto-rebuild]" not in message:
        print("SKIP 提交说明不含 [auto-rebuild]，第二道闸不启用")
    else:
        auto_bad = []
        for st, path in rows:
            if path == "sitemap.xml" or path.startswith("dist/"):
                continue
            auto_bad.append((st, path))
        if auto_bad:
            failed = True
            for st, path in auto_bad:
                print(f"FAIL {path} 自动重建只允许改 sitemap.xml 与 dist/（状态 {st}）")
        sitemap_touched = any(path == "sitemap.xml" for _, path in rows)
        if sitemap_touched:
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
                failed = True
                print(f"FAIL sitemap.xml {why}")
            if old_n != new_n:
                failed = True
                print("FAIL sitemap.xml <loc> 条数与父提交不一致")
        if not auto_bad and not failed:
            print("PASS 自动重建只改了允许的文件，且 sitemap 仅 lastmod、loc 条数不变")
        elif not auto_bad and sitemap_touched:
            # may have failed on sitemap content
            pass
        elif not auto_bad and not sitemap_touched:
            print("PASS 自动重建没有改 sitemap 以外的文件")

    if failed:
        print("结果：失败")
        return 1
    print("结果：通过")
    return 0


if __name__ == "__main__":
    sys.exit(main())
