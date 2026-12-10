#!/usr/bin/env python3
r"""发布树闸单元测试（用 git 对象构造提交，不改磁盘上的工作区文件）。

四个用例（2026-12-10 Kevin 21:33 定）：
  ①新增 .md → 失败
  ②删除 .md → 通过
  ③[auto-rebuild] 改 index.html 的文案 → 失败
  ④[auto-rebuild] 只把某页日期 2026-12-06 改 2026-12-10 → 通过

做法：在临时目录建一个空的裸 git 仓库，用 hash-object / mktree / commit-tree
直接写对象，再以 --base/--head 调用 scripts/check_publish_tree.py。
运行：python3 -m unittest -v scripts/test_check_publish_tree.py
"""

from __future__ import annotations

import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

GATE = Path(__file__).resolve().with_name("check_publish_tree.py")


def git_obj(repo: str, *args: str, stdin: bytes = b"") -> str:
    env = dict(os.environ, GIT_AUTHOR_NAME="t", GIT_AUTHOR_EMAIL="t@example.com",
               GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@example.com")
    out = subprocess.run(["git", "--git-dir", repo, *args], input=stdin,
                         stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True, env=env)
    return out.stdout.decode().strip()


def blob(repo: str, text: str) -> str:
    return git_obj(repo, "hash-object", "-w", "--stdin", stdin=text.encode("utf-8"))


def tree(repo: str, files: dict[str, str]) -> str:
    """files: 路径 → 内容。支持一层子目录。"""
    top: dict[str, str] = {}
    dirs: dict[str, dict[str, str]] = {}
    for path, content in files.items():
        if "/" in path:
            d, name = path.split("/", 1)
            dirs.setdefault(d, {})[name] = content
        else:
            top[path] = content
    entries = []
    for name, content in top.items():
        entries.append(f"100644 blob {blob(repo, content)}\t{name}")
    for d, sub in dirs.items():
        sub_entries = "\n".join(f"100644 blob {blob(repo, c)}\t{n}" for n, c in sub.items()) + "\n"
        sub_sha = git_obj(repo, "mktree", stdin=sub_entries.encode("utf-8"))
        entries.append(f"040000 tree {sub_sha}\t{d}")
    return git_obj(repo, "mktree", stdin=("\n".join(entries) + "\n").encode("utf-8"))


def commit(repo: str, files: dict[str, str], message: str, parent: str | None = None) -> str:
    args = ["commit-tree", tree(repo, files), "-m", message]
    if parent:
        args += ["-p", parent]
    return git_obj(repo, *args)


def run_gate(repo: str, base: str, head: str) -> tuple[int, str]:
    out = subprocess.run([sys.executable, str(GATE), "--base", base, "--head", head],
                         cwd=repo, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    return out.returncode, out.stdout


PAGE_OLD = """<!doctype html>
<html><body>
<h1>港新身份全周期</h1>
<p>资料整理日期：2026-12-06。</p>
</body></html>
"""


class PublishGateTests(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.repo = os.path.join(self._tmp.name, "objects.git")
        subprocess.run(["git", "init", "-q", "--bare", self.repo], check=True)
        self.base_files = {
            "index.html": PAGE_OLD,
            "about/index.html": "<html><body><p>关于</p></body></html>\n",
            "docs/CHANGELOG.md": "# 内部变更记录\n",
            "sitemap.xml": "<urlset>\n  <url>\n    <loc>https://www.harthelm.com/</loc>\n    <lastmod>2026-12-06</lastmod>\n  </url>\n</urlset>\n",
        }
        self.base = commit(self.repo, self.base_files, "base")

    def tearDown(self) -> None:
        self._tmp.cleanup()

    def check(self, files: dict[str, str], message: str) -> tuple[int, str]:
        head = commit(self.repo, files, message, self.base)
        code, log = run_gate(self.repo, self.base, head)
        print(f"\n--- 用例提交 {head[:7]} 说明：{message} 退出码 {code}\n{log.rstrip()}")
        return code, log

    def test_1_add_md_fails(self) -> None:
        files = dict(self.base_files, **{"notes/new.md": "新增内部说明\n"})
        code, log = self.check(files, "人工：新增 md")
        self.assertEqual(code, 1)
        self.assertIn("FAIL notes/new.md 发布树不允许内部文档", log)

    def test_2_delete_md_passes(self) -> None:
        files = {k: v for k, v in self.base_files.items() if k != "docs/CHANGELOG.md"}
        code, log = self.check(files, "人工：删除 md")
        self.assertEqual(code, 0)
        self.assertIn("结果：通过", log)

    def test_3_auto_rebuild_copy_change_fails(self) -> None:
        files = dict(self.base_files)
        files["index.html"] = PAGE_OLD.replace("港新身份全周期", "港新身份规划全新升级")
        code, log = self.check(files, "[auto-rebuild] parent=0000000")
        self.assertEqual(code, 1)
        self.assertIn("FAIL index.html 归一化后删除行与新增行不一致", log)
        self.assertIn("首处差异", log)

    def test_4_auto_rebuild_date_only_passes(self) -> None:
        files = dict(self.base_files)
        files["index.html"] = PAGE_OLD.replace("2026-12-06", "2026-12-10")
        code, log = self.check(files, "[auto-rebuild] parent=0000000")
        self.assertEqual(code, 0)
        self.assertIn("PASS index.html", log)
        self.assertIn("结果：通过", log)


if __name__ == "__main__":
    unittest.main(verbosity=2)
