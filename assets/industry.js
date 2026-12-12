/* GROK-UI-01 industry tool expand drawer — missing fields → Not recorded / 未记录 */
(function () {
  "use strict";
  var lang = (document.documentElement.lang || "zh").toLowerCase();
  var isEn = lang.indexOf("en") === 0;
  var NOT_RECORDED = isEn ? "Not recorded" : "未记录";
  var LABELS = isEn
    ? { version: "Version", license: "License", dataLoc: "Data location", install: "Install command", copy: "Copy", copied: "Copied", close: "Close" }
    : { version: "版本", license: "许可", dataLoc: "数据位置", install: "安装命令", copy: "复制", copied: "已复制", close: "关闭" };

  function field(v) {
    return v == null || String(v).trim() === "" ? NOT_RECORDED : String(v);
  }

  var root = document.createElement("div");
  root.id = "drawer-root";
  root.className = "drawer-root";
  root.hidden = true;
  root.innerHTML =
    '<button type="button" class="drawer-backdrop" aria-label="' + LABELS.close + '"></button>' +
    '<aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" tabindex="-1">' +
    '<button type="button" class="drawer-close" aria-label="' + LABELS.close + '">×</button>' +
    '<span class="hud" aria-hidden="true"><span class="tl"></span><span class="tr"></span><span class="bl"></span><span class="br"></span></span>' +
    '<h2 id="drawer-title"></h2><div class="cat" id="drawer-cat"></div><p class="desc" id="drawer-desc"></p>' +
    "<dl>" +
    "<div><dt>" + LABELS.version + '</dt><dd id="drawer-version"></dd></div>' +
    "<div><dt>" + LABELS.license + '</dt><dd id="drawer-lic"></dd></div>' +
    "<div><dt>" + LABELS.dataLoc + '</dt><dd id="drawer-data"></dd></div>' +
    "<div><dt>" + LABELS.install + "</dt><dd>" +
    '<div class="install-row"><code id="drawer-install"></code>' +
    '<button type="button" class="copy-btn" id="drawer-copy">' + LABELS.copy + "</button></div></dd></div>" +
    "</dl></aside>";
  document.body.appendChild(root);

  var lastFocus = null;
  function openDrawer(meta) {
    lastFocus = document.activeElement;
    document.getElementById("drawer-title").textContent = meta.name || "";
    document.getElementById("drawer-cat").textContent = meta.cat || "";
    document.getElementById("drawer-desc").textContent = meta.desc || "";
    document.getElementById("drawer-version").textContent = field(meta.version);
    document.getElementById("drawer-lic").textContent = field(meta.lic);
    document.getElementById("drawer-data").textContent = field(meta.data_loc);
    var install = field(meta.install);
    document.getElementById("drawer-install").textContent = install;
    var copyBtn = document.getElementById("drawer-copy");
    copyBtn.disabled = install === NOT_RECORDED;
    copyBtn.textContent = LABELS.copy;
    copyBtn.classList.remove("ok");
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
    }
  });

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-tool-open]");
    if (!btn) return;
    openDrawer({
      name: btn.getAttribute("data-name"),
      cat: btn.getAttribute("data-cat"),
      desc: btn.getAttribute("data-desc"),
      version: btn.getAttribute("data-version"),
      lic: btn.getAttribute("data-lic"),
      data_loc: btn.getAttribute("data-data-loc"),
      install: btn.getAttribute("data-install"),
    });
  });
})();
