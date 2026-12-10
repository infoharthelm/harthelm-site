# 变更记录

## 2026-12-10 核心产品聚焦 v2（已上线）

- 批准：Kevin。2026-12-10 20:00 选 A，按修改建议第 1 到 5 条改，三处先不动的保留；20:17 选 A，两个非页面文件一起清理；20:29 说「直接推上线」。
- 上线提交：`af3c31a`（2026-12-10 20:51，北京时间，infoharthelm 提交到 main，22 个文件）。随后自动重建追加 `bb63e88`（20:52，北京时间），把 sitemap 中 15 处更新日期从 2026-12-06 改成 2026-12-10，其余 21 处仍是 2026-12-06。
- 删除 8 则资讯与专才页的原因＝核心产品收窄。官网只保留高才通、优才、IANG、新加坡 EP，避免客户以为我们能做其他产品。

改动文件与原因：

1. 专才页三语 `asmtp/index.html`、`zh-hans/asmtp/index.html`、`en/asmtp/index.html`：整页专才介绍换成跳转到同语言服务页。文件保留、不删。加 noindex，canonical 指向服务页。原因＝核心产品收窄，专才不在服务范围。
2. `sitemap.xml`：去掉 3 个 /asmtp/，39 条变为 36 条。原因＝专才页已下线，不再列入站点地图。
3. 关于我们三语 `about/index.html`、`zh-hans/about/index.html`、`en/about/index.html`：对象名单删掉专才。原因＝核心产品收窄。
4. 服务页三语 `services/index.html`、`zh-hans/services/index.html`、`en/services/index.html`：计划说明 9 条变为 4 条，只留高才通、优才、IANG、新加坡 EP。引导句删掉「其他司法管轄區的公開整理見資訊頁」。英文删句后 “there” 失去指代，改成 “on the briefings page”。原因＝核心产品收窄。
5. 资讯页三语 `insights/index.html`、`zh-hans/insights/index.html`、`en/insights/index.html`：12 则变为 4 则。删掉的 8 则是专才、新资本投资者入境计划、非本地学生来港就读、单程证、新加坡公司服务供应商与视频验证、土耳其投资入籍、马耳他永久居留、美国 EB-1A。留下的 4 则内容未改。页头「12 則」改「4 則」。原因＝核心产品收窄。
6. 首页和工具页三语 `index.html`、`zh-hans/index.html`、`en/index.html`、`tools/index.html`、`zh-hans/tools/index.html`、`en/tools/index.html`：「IANG 與專才不在這個自測入口內」改为「IANG 不在這個自測入口內」。原因＝不再把专才写成一项服务。
7. `data/policy.json`：删掉「新资本投资者入境计划」一条，3 条变为 2 条。原因＝该条不是核心产品。
8. `site-src/content.mjs`、`site-src/render.mjs`：同步上述文字，并删掉未引用的旧产品字串，避免自动重建把旧内容带回来。`render.mjs` 只改注释和一条报错文字，逻辑不变。

当时先不动的三处：IANG 专页和资讯页里区分学生签证的句子；渠道合作页「致教育留學機構與渠道夥伴」；香港公司注册、记账年审、「續簽節點與永居規劃」。其中渠道合作页由下面这条收尾处理。

## 2026-12-10 收尾

- 批准：Kevin。2026-12-10 21:10 对第 5 项选 A：承认不做留学延伸。渠道措辞改为只做身份续签转介，并在本记录记明。2026-12-10 21:13 选 B：追加提交到 main，会上线。
- 本次提交不改 sitemap、不改 CNAME、不改 Pages 设置。若仓库自动重建随后改了 sitemap 的更新日期，以线上核对结果为准。

1. 渠道页 `b2b.html`、`zh-hans/b2b.html`、`en/b2b.html`，以及首页三语入口块、生成源码 `site-src/content.mjs`：删掉「致教育留學機構與渠道夥伴」，改为「致渠道夥伴：我們只做身份續簽轉介」。引导句删掉「學生畢業後的」。卡片「直接向學生客戶推廣業務」改为「直接向轉介客戶推廣業務」。底部「歡迎教育留學機構約談合作」改为「歡迎渠道夥伴約談合作」。原因＝Kevin 选 A，承认不做留学延伸，渠道只做身份续签转介。复核原稿曾写「自僱落地」，未采用。
2. `data/policy.json`：`date` 从 2026-10-28 改为 2026-12-10；`window` 从「2026-10-24 至 2026-10-28」改为 2026-12-10；`status` 末尾加「本期已按核心产品范围调整（3 条 → 2 条）」。原因＝删条目时日期没有同步。
3. 专才三语跳转页及 `site-src/render.mjs` 里的跳转文字：「本頁已停用，正在前往服務頁。」改为「本計劃不在我方服務範圍。如需了解現有服務，請見服務頁。」英文改为 “This scheme is not within our service scope. For our current services, please see the Services page.” noindex、canonical、meta refresh、JS 跳转四层保留。原因＝「已停用」会让老访客以为网站坏了。
