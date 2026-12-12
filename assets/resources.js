/* GROK-UI-01 overview shelf — filter / search / drawer / count-up */
(function () {
  "use strict";
  var dataEl = document.getElementById("tools-data");
  if (!dataEl) return;
  var data = JSON.parse(dataEl.textContent);
  var grid = document.getElementById("grid");
  var chips = document.getElementById("chips");
  var q = document.getElementById("q");
  var empty = document.getElementById("empty");
  var lang = (document.documentElement.lang || "zh").toLowerCase();
  var isEn = lang.indexOf("en") === 0;

  var STATUS = isEn
    ? { live: ["Delivered", "live"], run: ["Testing", "gate"], cand: ["Candidate", "lic"] }
    : { live: ["已交付", "live"], run: ["试跑中", "gate"], cand: ["候选", "lic"] };
  var ALL = isEn ? "All" : "全部";
  var NOT_RECORDED = isEn ? "Not recorded" : "未记录";
  var LABELS = isEn
    ? { version: "Version", license: "License", dataLoc: "Data location", install: "Install command", copy: "Copy", copied: "Copied", gate: "Gate" }
    : { version: "版本", license: "许可", dataLoc: "数据位置", install: "安装命令", copy: "复制", copied: "已复制", gate: "门槛" };

  var inds = [ALL].concat(Array.from(new Set(data.map(function (d) { return d.ind; }))));
  var cur = ALL;

  inds.forEach(function (ind, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (i === 0 ? " on" : "");
    b.textContent = ind;
    b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
    b.addEventListener("click", function () {
      cur = ind;
      Array.prototype.forEach.call(chips.children, function (c) {
        var on = c === b;
        c.classList.toggle("on", on);
        c.setAttribute("aria-pressed", on ? "true" : "false");
      });
      render();
    });
    chips.appendChild(b);
  });

  function field(v) {
    return v == null || String(v).trim() === "" ? NOT_RECORDED : String(v);
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function cardHtml(d) {
    var st = STATUS[d.status] || STATUS.cand;
    var g = d.get || (typeof GET_MAP !== "undefined" ? GET_MAP[d.name] : null) || {};
    var flag = g.type === "download"
      ? '<span class="get-flag dl">' + (isEn ? "↓ download" : "↓ 可下载") + "</span>"
      : g.type === "remote"
        ? '<span class="get-flag rm">' + (isEn ? "remote setup" : "远程安装") + "</span>"
        : "";
    return (
      '<button type="button" class="card" data-id="' + escapeHtml(d.id) + '" aria-haspopup="dialog">' +
      '<span class="hud" aria-hidden="true"><span class="tl"></span><span class="tr"></span><span class="bl"></span><span class="br"></span></span>' +
      flag +
      '<div class="head"><div class="badge" aria-hidden="true">' + escapeHtml(d.initial || "?") + "</div>" +
      "<div><h3>" + escapeHtml(d.name) + '</h3><div class="cat">' + escapeHtml(d.cat) + "</div></div></div>" +
      "<p>" + escapeHtml(d.desc) + "</p>" +
      '<div class="tags"><span class="t ' + st[1] + '">' + escapeHtml(st[0]) + "</span>" +
      '<span class="t gate">' + escapeHtml(LABELS.gate) + " " + escapeHtml(d.gate) + "</span>" +
      '<span class="t lic">' + escapeHtml(d.lic) + "</span></div></button>"
    );
  }

  function render() {
    var kw = q.value.trim().toLowerCase();
    var list = data.filter(function (d) {
      var okInd = cur === ALL || d.ind === cur;
      var blob = (d.name + " " + d.cat + " " + d.desc + " " + d.ind).toLowerCase();
      var okKw = !kw || blob.indexOf(kw) !== -1;
      return okInd && okKw;
    });
    grid.innerHTML = list.map(cardHtml).join("");
    empty.style.display = list.length ? "none" : "block";
  }

  q.addEventListener("input", render);
  grid.addEventListener("click", function (e) {
    var btn = e.target.closest(".card");
    if (!btn) return;
    var item = data.find(function (d) { return d.id === btn.getAttribute("data-id"); });
    if (item) openDrawer(item);
  });

  /* 获取方式映射（Hermes 2026-12-12 追加；A 级可下载，B 级只做远程安装协助，不暴露来源仓库） */
  var GET_MAP = {
    "文档提取": { type: "download", url: "https://drive.google.com/open?id=1loT_o1KcmV0zmx5qoylN2gx_7DkAM6j-" },
    "静态建站": { type: "download", url: "https://drive.google.com/open?id=1FvRMcBlazMVChqJveS4MXimKOJsCJw-v" },
    "本地备份": { type: "download", url: "https://drive.google.com/open?id=19kXNiQwNT9vba8LVO-kVBG9A2ba6hig3" },
    "命令行记账": { type: "download", url: "https://drive.google.com/open?id=1Xap6ikMkYLAC0fMFv637NLgtu1F4Y_za" },
    "文件入口": { type: "download", url: "https://drive.google.com/open?id=11hKK8FsbHxvUZ8RDCfGm4Rx3oHgdcr_K" },
    "多币种记账": { type: "remote" },
    "文字识别引擎": { type: "remote" },
    "PDF 工具箱": { type: "remote" },
    "公司记账": { type: "remote" },
    "任务看板": { type: "remote" },
    "内部知识库": { type: "remote" },
    "开票与收款": { type: "remote" },
    "项目与里程碑": { type: "remote" },
    "报价与发票": { type: "remote" }
  };

  /* Drawer */
  var root = document.createElement("div");
  root.id = "drawer-root";
  root.className = "drawer-root";
  root.hidden = true;
  root.innerHTML =
    '<button type="button" class="drawer-backdrop" aria-label="' + (isEn ? "Close" : "关闭") + '"></button>' +
    '<aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" tabindex="-1">' +
    '<button type="button" class="drawer-close" aria-label="' + (isEn ? "Close" : "关闭") + '">×</button>' +
    '<span class="hud" aria-hidden="true"><span class="tl"></span><span class="tr"></span><span class="bl"></span><span class="br"></span></span>' +
    '<h2 id="drawer-title"></h2><div class="cat" id="drawer-cat"></div><p class="desc" id="drawer-desc"></p>' +
    "<dl>" +
    "<div><dt>" + LABELS.version + '</dt><dd id="drawer-version"></dd></div>' +
    "<div><dt>" + LABELS.license + '</dt><dd id="drawer-lic"></dd></div>' +
    "<div><dt>" + LABELS.dataLoc + '</dt><dd id="drawer-data"></dd></div>' +
    "<div><dt>" + LABELS.install + "</dt><dd>" +
    '<div class="install-row"><code id="drawer-install"></code>' +
    '<button type="button" class="copy-btn" id="drawer-copy">' + LABELS.copy + "</button></div></dd></div>" +
    "</dl>" +
    '<div class="get-block" id="drawer-get"></div>' +
    "</aside>";
  document.body.appendChild(root);

  var lastFocus = null;
  function openDrawer(d) {
    lastFocus = document.activeElement;
    document.getElementById("drawer-title").textContent = d.name;
    document.getElementById("drawer-cat").textContent = d.cat;
    document.getElementById("drawer-desc").textContent = d.desc;
    document.getElementById("drawer-version").textContent = field(d.version);
    document.getElementById("drawer-lic").textContent = field(d.lic);
    document.getElementById("drawer-data").textContent = field(d.data_loc || d.dataLoc);
    var install = field(d.install);
    var code = document.getElementById("drawer-install");
    code.textContent = install;
    var copyBtn = document.getElementById("drawer-copy");
    var canCopy = install !== NOT_RECORDED;
    copyBtn.disabled = !canCopy;
    copyBtn.textContent = LABELS.copy;
    copyBtn.classList.remove("ok");
    var getBox = document.getElementById("drawer-get");
    var g = d.get || (typeof GET_MAP !== "undefined" ? GET_MAP[d.name] : null) || {};
    if (g.type === "download" && g.url) {
      getBox.innerHTML = '<a class="btn-get" href="' + g.url + '" target="_blank" rel="noopener">' +
        (isEn ? "↓ Download package (with cheat-sheet)" : "↓ 下载安装包（含速查卡）") + '</a>' +
        '<p class="get-note">' + (isEn ? "Linux server build. Unzip and run; data stays on your machine." : "Linux 服务器版；解压即用，数据不出本机。") + '</p>';
    } else if (g.type === "remote") {
      var subj = encodeURIComponent((isEn ? "Remote install: " : "远程安装协助：") + d.name);
      getBox.innerHTML = '<a class="btn-get btn-remote" href="mailto:office@harthelm.com?subject=' + subj + '">' +
        (isEn ? "Remote install assistance (phone + remote control)" : "远程安装协助（电话＋远程控制）") + '</a>' +
        '<p class="get-note">' + (isEn ? "Includes environment check and setup; no on-site visit." : "含环境检查与安装；不上门。") + '</p>';
    } else {
      getBox.innerHTML = '<p class="get-note">' + (isEn ? "Not released yet." : "尚未开放获取。") + '</p>';
    }
    root.hidden = false;
    document.body.classList.add("drawer-open");
    root.querySelector(".drawer").focus();
  }
  function closeDrawer() {
    root.hidden = true;
    document.body.classList.remove("drawer-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  root.querySelector(".drawer-backdrop").addEventListener("click", closeDrawer);
  root.querySelector(".drawer-close").addEventListener("click", closeDrawer);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !root.hidden) closeDrawer();
  });
  document.getElementById("drawer-copy").addEventListener("click", function () {
    var text = document.getElementById("drawer-install").textContent;
    if (!text || text === NOT_RECORDED) return;
    var btn = document.getElementById("drawer-copy");
    function ok() {
      btn.textContent = LABELS.copied;
      btn.classList.add("ok");
      setTimeout(function () {
        btn.textContent = LABELS.copy;
        btn.classList.remove("ok");
      }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok).catch(function () {});
    } else {
      var ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); ok(); } catch (e) {}
      document.body.removeChild(ta);
    }
  });

  /* Count-up */
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function count(el, to, dur) {
    if (!el) return;
    if (reduce) { el.textContent = String(to); return; }
    var start = null;
    function step(t) {
      if (start == null) start = t;
      var p = Math.min((t - start) / dur, 1);
      el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var live = data.filter(function (d) { return d.status === "live"; });
  count(document.getElementById("s-tools"), live.length, 1100);
  count(document.getElementById("s-ind"), new Set(live.map(function (d) { return d.ind; })).size, 1100);
  count(document.getElementById("s-video"), 0, 900);

  render();
})();
