import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  ADDRESS,
  CASES,
  PHONE_DISPLAY,
  PHONE_WA,
  POLICIES,
  RENEWAL_DIAGNOSIS_LABEL,
  SCHEMES,
  SITE_ORIGIN,
  STR,
} from "./content.mjs";
import {
  EMAIL,
  LANGS,
  absoluteUrlFor,
  alternates,
  ctaBand,
  emitChromeJs,
  esc,
  footer,
  navHtml,
  seoHeadBlock,
  shell,
  t,
  tx,
  urlFor,
} from "./chrome.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..");
const env = typeof process !== "undefined" && process.env ? process.env : {};
const OUT = env.HARTHELM_OUT ? resolve(env.HARTHELM_OUT) : ROOT;
function assertWritable(dir) {
  const norm = dir.replaceAll("\\", "/");
  const allowed = norm.endsWith("/harthelm-site") || norm.includes("/harthelm-out") || norm.startsWith("/tmp/");
  if (!allowed) throw new Error("Refusing to write outside harthelm-site: " + dir);
}
assertWritable(OUT);

function waDiagnosis(lang) {
  const text = t(lang, "dx.paid.cta") + " " + RENEWAL_DIAGNOSIS_LABEL[lang];
  return `https://wa.me/${PHONE_WA}?text=${encodeURIComponent(text)}`;
}


function nowrapLead(lang) {
  let s = esc(t(lang, "hero.lead"));
  s = s.replaceAll("新加坡 EP", '<span class="nowrap">新加坡 EP</span>');
  s = s.replaceAll("Singapore Employment Pass", '<span class="nowrap">Singapore Employment Pass</span>');
  return s;
}

function stepGrid(items) {
  return `<div class="steps">${items.map(([n, title, body]) => {
    return `<div class="step"><div class="n">${esc(n)}</div><h3>${esc(title)}</h3><p>${esc(body)}</p></div>`;
  }).join("")}</div>`;
}

function flowLine(labels) {
  return `<div class="flow">${labels.map((label, index) => {
    const chip = `<span class="chip">${esc(label)}</span>`;
    return index === 0 ? chip : `<span class="arrow" aria-hidden="true">→</span>${chip}`;
  }).join("")}</div>`;
}

function introVideo(lang) {
  return `<div class="media-frame">
        <video class="hero-video-player" controls playsinline webkit-playsinline preload="none" poster="/assets/video/harthelm-intro-poster.webp" width="1920" height="1080" aria-label="${esc(t(lang, "video.aria"))}">
          <source src="/assets/video/harthelm-intro-v1.3.mp4" type="video/mp4">
        </video>
      </div>`;
}

function home(lang) {
  const label = RENEWAL_DIAGNOSIS_LABEL[lang];
  const stages = [
    [label, t(lang, "life.s1b")],
    [t(lang, "life.s2"), t(lang, "life.s2b")],
    [t(lang, "life.s3"), t(lang, "life.s3b")],
    [t(lang, "life.s4"), t(lang, "life.s4b")],
  ];
  const cards = stages.map(([title, body], index) => {
    return `<article class="card is-animate"><div class="idx">0${index + 1}</div><h3>${esc(title)}</h3><p>${esc(body)}</p></article>`;
  }).join("");
  const toolCards = [
    ["tools.check.badge", "dx.free.title", "home.tools.1b", "/selfcheck/", "dx.free.cta"],
    ["tools.board.badge", "tools.board.title", "home.tools.2b", urlFor(lang, "tools/index.html") + "#client-board", "nav.tools"],
    ["tools.video.badge", "home.tools.3t", "home.tools.3b", urlFor(lang, "tools/index.html") + "#intro-video", "nav.tools"],
  ].map(([badge, title, body, href, cta]) => {
    return `<article class="card is-animate"><div class="mark">${esc(t(lang, badge))}</div><h3>${esc(t(lang, title))}</h3><p>${esc(t(lang, body))}</p><p><a class="btn btn-line" href="${esc(href)}">${esc(t(lang, cta))}</a></p></article>`;
  }).join("");
  const scene = (id) => `<article class="card is-animate">
    <div class="idx">${esc(t(lang, "scene." + id + ".tag"))}</div>
    <h3>${esc(t(lang, "scene." + id + ".title"))}</h3>
    <p class="muted">${esc(t(lang, "scene.a.timeLabel"))} ${esc(t(lang, "scene." + id + ".time"))}</p>
    <p>${esc(t(lang, "scene." + id + ".body"))}</p>
    <p>${esc(t(lang, "scene." + id + ".out"))}</p>
  </article>`;
  const dxItems = [1, 2, 3, 4].map((n) => `<li>${esc(t(lang, "dx.i" + n))}</li>`).join("");
  const freeItems = [1, 2, 3, 4].map((n) => `<li>${esc(t(lang, "dx.f" + n))}</li>`).join("");
  const body = `<section class="hero hero-split">
    <div class="wrap">
      <div class="hero-copy">
        <p class="eyebrow">${esc(t(lang, "hero.eyebrow"))}</p>
        <h1>${esc(t(lang, "hero.l1"))}<br><span>${esc(t(lang, "hero.l2"))}</span></h1>
        <hr class="rule">
        <p class="lead">${nowrapLead(lang)}</p>
        <div class="hero-actions">
          <a class="btn btn-gold" href="${esc(urlFor(lang, "tools/index.html"))}">${esc(t(lang, "hero.ctaTools"))}</a>
          <a class="btn btn-ghost" href="${esc(urlFor(lang, "process/index.html"))}">${esc(t(lang, "hero.ctaProcess"))}</a>
          <a class="btn btn-ghost" href="#diagnosis">${esc(t(lang, "hero.ctaBook"))}</a>
        </div>
        <div class="hero-facts" aria-label="facts">
          <div class="fact"><strong>${esc(t(lang, "trust.years"))}</strong><span>${esc(t(lang, "trust.yearsLabel"))}</span></div>
          <div class="fact"><strong>${esc(t(lang, "trust.seats"))}</strong><span>${esc(t(lang, "trust.seatsLabel"))}</span></div>
          <div class="fact"><strong>${esc(t(lang, "trust.casesNum"))}</strong><span>${esc(t(lang, "trust.casesShort"))}</span></div>
        </div>
      </div>
      <div class="hero-media">
        <div class="hero-video">
          <img class="hero-video-poster" src="/assets/video/harthelm-intro-poster.webp" alt="${esc(t(lang, "video.alt"))}" width="1920" height="1080">
          <video class="hero-video-player" controls playsinline webkit-playsinline preload="none" poster="/assets/video/harthelm-intro-poster.webp" width="1920" height="1080" aria-label="${esc(t(lang, "video.aria"))}">
            <source src="/assets/video/harthelm-intro-v1.3.mp4" type="video/mp4">
          </video>
        </div>
        <p class="video-caption">${esc(t(lang, "video.caption"))}</p>
      </div>
    </div>
  </section>
  <section class="section section-ivory" id="lifecycle">
    <div class="wrap">
      <div class="center">
        <p class="kicker">${esc(t(lang, "life.kicker"))}</p>
        <h2>${esc(t(lang, "life.title"))}</h2>
        <p class="intro">${esc(t(lang, "life.intro"))}</p>
      </div>
      <div class="cards-4">${cards}</div>
      <p class="intro" style="margin-top:22px">${esc(t(lang, "life.caveat"))}</p>
    </div>
  </section>
  <section class="section section-paper" id="tech">
    <div class="wrap">
      <div class="center">
        <p class="kicker">${esc(t(lang, "home.tools.kicker"))}</p>
        <h2>${esc(t(lang, "home.tools.title"))}</h2>
        <p class="intro">${esc(t(lang, "home.tools.intro"))}</p>
      </div>
      <div class="cards-3">${toolCards}</div>
      <p class="center" style="margin-top:22px"><a class="btn btn-line" href="${esc(urlFor(lang, "tools/index.html"))}">${esc(t(lang, "home.tools.more"))}</a></p>
    </div>
  </section>
  <section class="section section-ivory" id="delivery-steps">
    <div class="wrap">
      <div class="center">
        <p class="kicker">${esc(t(lang, "home.flow.kicker"))}</p>
        <h2>${esc(t(lang, "home.flow.title"))}</h2>
      </div>
      ${stepGrid([1, 2, 3, 4].map((n) => ["0" + n, t(lang, "home.flow." + n + "t"), t(lang, "home.flow." + n + "b")]))}
      <p class="center" style="margin-top:22px"><a class="btn btn-line" href="${esc(urlFor(lang, "process/index.html"))}">${esc(t(lang, "home.flow.more"))}</a></p>
    </div>
  </section>
  <section class="section section-paper" id="scenes">
    <div class="wrap">
      <div class="center">
        <h2>${esc(t(lang, "scene.title"))}</h2>
        <p class="intro">${esc(t(lang, "scene.intro"))}</p>
      </div>
      <div class="cards-2">${scene("a")}${scene("b")}</div>
      <p class="center" style="margin-top:22px">
        <a href="${esc(urlFor(lang, "cases.html"))}">${esc(t(lang, "scene.more"))}</a>
        · <a href="${esc(urlFor(lang, "case.html"))}">${esc(t(lang, "scene.legacy"))}</a>
      </p>
    </div>
  </section>
  <section class="section section-ivory" id="diagnosis">
    <div class="wrap">
      <div class="center">
        <p class="kicker">${esc(t(lang, "dx.kicker"))}</p>
        <h2>${esc(t(lang, "dx.title"))}</h2>
        <p class="intro">${esc(t(lang, "dx.intro"))}</p>
      </div>
      <div class="split">
        <article class="panel panel-navy is-animate">
          <div class="badge">${esc(t(lang, "dx.paid.badge"))}</div>
          <h3>${esc(label)}${esc(t(lang, "dx.paid.rest"))}</h3>
          <p class="price">${esc(t(lang, "dx.paid.quote"))} <small>${esc(t(lang, "dx.paid.note"))}</small></p>
          <ul>${dxItems}</ul>
          <a class="btn btn-gold btn-block" href="${esc(waDiagnosis(lang))}" target="_blank" rel="noopener">${esc(t(lang, "dx.paid.cta"))}</a>
        </article>
        <article class="panel panel-light is-animate">
          <div class="badge">${esc(t(lang, "dx.free.badge"))}</div>
          <h3>${esc(t(lang, "dx.free.title"))}</h3>
          <p class="price">${esc(t(lang, "dx.free.price"))} <small>${esc(t(lang, "dx.free.note"))}</small></p>
          <ul>${freeItems}</ul>
          <a class="btn btn-line btn-block" href="/selfcheck/">${esc(t(lang, "dx.free.cta"))}</a>
        </article>
      </div>
      <div class="band">
        <div>
          <strong>${esc(t(lang, "b2b.title"))}</strong>
          <p>${esc(t(lang, "b2b.body"))}</p>
        </div>
        <a href="${esc(urlFor(lang, "b2b.html"))}">${esc(t(lang, "b2b.cta"))} →</a>
      </div>
    </div>
  </section>`;
  return shell(lang, "index.html", t(lang, "meta.home.title"), t(lang, "meta.home.desc"), body);
}

function pageHead(lang, title, lead) {
  return `<header class="page-head"><div class="wrap-s"><p class="kicker">HARTHELM</p><h1>${esc(title)}</h1><p class="intro">${lead}</p></div></header>`;
}

function about(lang) {
  const label = RENEWAL_DIAGNOSIS_LABEL[lang];
  const body = `${pageHead(lang, t(lang, "about.title"), esc(t(lang, "about.lead")))}
  <article class="prose"><div class="wrap-s">
    <p>${esc(t(lang, "about.p1"))}</p>
    <p>${esc(t(lang, "about.p2"))}</p>
    <h2>${esc(t(lang, "about.doTitle"))}</h2>
    <ul>
      <li>${esc(label)}：${esc(t(lang, "about.do1"))}</li>
      <li>${esc(t(lang, "about.do2"))}</li>
      <li>${esc(t(lang, "about.do3"))}</li>
      <li>${esc(t(lang, "about.do4"))}</li>
    </ul>
    <h2>${esc(t(lang, "about.dontTitle"))}</h2>
    <ul>
      <li>${esc(t(lang, "about.dont1"))}</li>
      <li>${esc(t(lang, "about.dont2"))}</li>
      <li>${esc(t(lang, "about.dont3"))}</li>
      <li>${esc(t(lang, "about.dont4"))}</li>
    </ul>
    <h2>${esc(t(lang, "about.brandTitle"))}</h2>
    <p>HARTHELM</p>
    <p>Email <a href="mailto:office@harthelm.com">office@harthelm.com</a></p>
    <h2>${esc(t(lang, "about.factsTitle"))}</h2>
    <p>${esc(t(lang, "about.factsBody"))}</p>
    <ul>
      <li>${esc(t(lang, "trust.years"))} · ${esc(t(lang, "trust.yearsLabel"))}</li>
      <li>${esc(t(lang, "trust.seats"))} · ${esc(t(lang, "trust.seatsLabel"))}</li>
      <li>${esc(ADDRESS[lang])}</li>
      <li><a href="https://wa.me/${PHONE_WA}">${esc(PHONE_DISPLAY)}</a></li>
    </ul>
  </div></article>`;
  return shell(lang, "about/index.html", "HARTHELM · " + t(lang, "about.title"), t(lang, "about.lead"), body);
}

function services(lang) {
  const label = RENEWAL_DIAGNOSIS_LABEL[lang];
  const stages = [
    [label, t(lang, "life.s1b")],
    [t(lang, "life.s2"), t(lang, "life.s2b")],
    [t(lang, "life.s3"), t(lang, "life.s3b")],
    [t(lang, "life.s4"), t(lang, "life.s4b")],
  ].map(([title, text], index) => `<article class="card is-animate"><div class="idx">0${index + 1}</div><h3>${esc(title)}</h3><p>${esc(text)}</p></article>`).join("");
  const schemes = SCHEMES.map((item) => {
    const href = item.href.startsWith("/insights/") || item.href.startsWith("/asmtp") || item.href.startsWith("/iang")
      ? urlFor(lang, item.href === "/asmtp/" ? "asmtp/index.html" : item.href === "/iang/" ? "iang/index.html" : "insights/index.html") + (item.href.includes("#") ? item.href.slice(item.href.indexOf("#")) : "")
      : item.href;
    return `<li><a href="${esc(href)}">${esc(tx(lang, item.title))}</a></li>`;
  }).join("");
  const body = `${pageHead(lang, t(lang, "svc.title"), esc(t(lang, "svc.lead")))}
  <article class="prose"><div class="wrap">
    <div class="cards-4">${stages}</div>
    <p>${esc(t(lang, "life.caveat"))}</p>
    <h2>${esc(t(lang, "svc.schemeTitle"))}</h2>
    <p>${esc(t(lang, "svc.schemeLead"))}</p>
    <ul class="link-list">${schemes}</ul>
    <p><a class="btn btn-line" href="${esc(urlFor(lang, "index.html"))}#diagnosis">${esc(label)}</a>
    <a class="btn btn-line" href="/selfcheck/">${esc(t(lang, "dx.free.cta"))}</a></p>
    <p>${esc(t(lang, "svc.also"))} <a href="${esc(urlFor(lang, "tools/index.html"))}">${esc(t(lang, "nav.tools"))}</a> · <a href="${esc(urlFor(lang, "process/index.html"))}">${esc(t(lang, "nav.process"))}</a></p>
  </div></article>`;
  return shell(lang, "services/index.html", "HARTHELM · " + t(lang, "svc.title"), t(lang, "svc.lead"), body);
}

function wideHead(lang, kicker, title, lead) {
  return `<header class="page-head"><div class="wrap"><p class="kicker">${esc(kicker)}</p><h1>${esc(title)}</h1><p class="intro">${lead}</p></div></header>`;
}

function tools(lang) {
  const RES_POOL = {
    hant: {
      badge: "OPC 服務",
      title: "工具資源庫：一人公司能直接用的工具",
      body: "資源庫現有 36 件已實測工具，覆蓋 10 個行業，並有 8 條業務鏈、3 條流程改造與 28 個固定應用場景；另有 12 則自測案例。每件工具標明門檻與許可證，數字分實測與推算。這是 OPC 服務的一部分，可按需單獨了解。",
      cta: "看工具資源庫 →",
      links: [["resources/index.html", "看工具資源庫 →"], ["resources/scenarios/index.html", "看應用場景 →"], ["resources/cases/index.html", "看自測案例 →"]],
    },
    hans: {
      badge: "OPC 服务",
      title: "工具资源库：一人公司能直接用的工具",
      body: "资源库现有 36 件已实测工具，覆盖 10 个行业，并有 8 条业务链、3 条流程改造与 28 个固定应用场景；另有 12 则自测案例。每件工具标明门槛与许可证，数字分实测与推算。这是 OPC 服务的一部分，可按需单独了解。",
      cta: "看工具资源库 →",
      links: [["resources/index.html", "看工具资源库 →"], ["resources/scenarios/index.html", "看应用场景 →"], ["resources/cases/index.html", "看自测案例 →"]],
    },
    en: {
      badge: "OPC service",
      title: "Tool library: tools a company of one can actually use",
      body: "The library now holds 36 tested tools across 10 industries, plus 8 business chains, 3 workflow makeovers and 28 fixed scenarios, with 8 self-test cases. Each tool shows its gate and licence; numbers are marked measured or estimated. It is part of our OPC service.",
      cta: "Open the tool library →",
      links: [["resources/index.html", "Open the tool library →"], ["resources/scenarios/index.html", "See scenarios →"], ["resources/cases/index.html", "See self-test cases →"]],
    },
  };
  const steps = stepGrid([
    ["1", t(lang, "tools.check.s1t"), t(lang, "tools.check.s1b")],
    ["2", t(lang, "tools.check.s2t"), t(lang, "tools.check.s2b")],
    ["3", t(lang, "tools.check.s3t"), t(lang, "tools.check.s3b")],
    ["4", t(lang, "tools.check.s4t"), t(lang, "tools.check.s4b")],
  ]);
  const body = `${wideHead(lang, t(lang, "tools.kicker"), t(lang, "tools.title"), esc(t(lang, "tools.lead")))}
  <section class="section section-ivory" id="intro-video">
    <div class="wrap">
      <div class="mark">${esc(t(lang, "tools.video.badge"))}</div>
      <h2>${esc(t(lang, "tools.video.title"))}</h2>
      <p class="intro">${esc(t(lang, "tools.video.body"))}</p>
      ${introVideo(lang)}
    </div>
  </section>
  <section class="section section-paper" id="selfcheck">
    <div class="wrap">
      <div class="mark">${esc(t(lang, "tools.check.badge"))}</div>
      <h2>${esc(t(lang, "tools.check.title"))}</h2>
      <p class="intro">${esc(t(lang, "tools.check.body"))}</p>
      ${steps}
      <p style="margin-top:18px"><a class="btn btn-gold" href="/selfcheck/">${esc(t(lang, "dx.free.cta"))}</a></p>
      <p class="note-box">${esc(t(lang, "tools.check.note"))}</p>
    </div>
  </section>
  <section class="section section-ivory" id="client-board">
    <div class="wrap">
      <div class="mark">${esc(t(lang, "tools.board.badge"))}</div>
      <h2>${esc(t(lang, "tools.board.title"))}</h2>
      <p class="intro">${esc(t(lang, "tools.board.body"))}</p>
      <div class="cards-2">
        <article class="card">
          <h3>${esc(t(lang, "tools.board.1t"))}</h3>
          <img class="mock-img" src="/assets/mock-boards/lead-diagnosis-board.jpg" alt="${esc(t(lang, "tools.board.1alt"))}" width="1280" height="720">
        </article>
        <article class="card">
          <h3>${esc(t(lang, "tools.board.2t"))}</h3>
          <img class="mock-img" src="/assets/mock-boards/engaged-client-board.jpg" alt="${esc(t(lang, "tools.board.2alt"))}" width="1280" height="720">
        </article>
      </div>
      <p class="note-box">${esc(t(lang, "tools.board.warn"))}</p>
    </div>
  </section>
  <section class="section section-paper" id="resource-pool">
    <div class="wrap">
      <div class="mark">${esc(RES_POOL[lang].badge)}</div>
      <h2>${esc(RES_POOL[lang].title)}</h2>
      <p class="intro">${esc(RES_POOL[lang].body)}</p>
      <p style="margin-top:16px">${RES_POOL[lang].links.map(([href, label]) => `<a class="btn btn-line" href="${esc(urlFor(lang, href))}">${esc(label)}</a>`).join(" ")}</p>
    </div>
  </section>`;
  return shell(lang, "tools/index.html", "HARTHELM · " + t(lang, "tools.title"), t(lang, "tools.lead"), body);
}

function process(lang) {
  const label = RENEWAL_DIAGNOSIS_LABEL[lang];
  const line = stepGrid([
    ["01", label, t(lang, "proc.s1b")],
    ["02", t(lang, "life.s2"), t(lang, "proc.s2b")],
    ["03", t(lang, "life.s3"), t(lang, "proc.s3b")],
    ["04", t(lang, "life.s4"), t(lang, "proc.s4b")],
  ]);
  // 六个交付步骤：全部取自 A-C-01 已交付内容的结构（诊断→清点→核对→递交→跟进→结果与后续），
  // 用对客语言重写，不含内部状态机、代号与审批链。
  const deliverySteps = [
    [
      { hant: "初次了解", hans: "初次了解", en: "First conversation" },
      { hant: "一份風險與路徑對照：哪條路走得通、哪條走不通", hans: "一份风险与路径对照：哪条路走得通、哪条走不通", en: "A risk and route comparison: which paths are open and which are not" },
      { hant: "先講邊界，再談委託", hans: "先讲边界，再谈委托", en: "Boundaries first, engagement second" },
    ],
    [
      { hant: "資料清點", hans: "资料清点", en: "Paper inventory" },
      { hant: "一份資料清單＋缺口清單，逐項標明必須與可補", hans: "一份资料清单＋缺口清单，逐项标明必须与可补", en: "A paper list and a gap list, each item marked required or optional" },
      { hant: "按你的實際情況列，不套模板", hans: "按你的实际情况列，不套模板", en: "Built from your facts, not a template" },
    ],
    [
      { hant: "準備與核對", hans: "准备与核对", en: "Prepare and check" },
      { hant: "逐項核對後的資料包，以及需要你本人辦理的事項清單", hans: "逐项核对后的资料包，以及需要你本人办理的事项清单", en: "A checked paper set, plus the list of items only you can do" },
      { hant: "公司註冊、租約厘印、強積金、審計底稿由我們協助整理", hans: "公司注册、租约厘印、强积金、审计底稿由我们协助整理", en: "Incorporation, lease stamping, MPF and audit papers are what we organise" },
    ],
    [
      { hant: "遞交", hans: "递交", en: "Filing" },
      { hant: "遞交回執與檔案編號，以及後續時程", hans: "递交回执与档案编号，以及后续时程", en: "The receipt and file reference, plus what happens next and when" },
      { hant: "須本人遞交或到場的部分，由你完成", hans: "须本人递交或到场的部分，由你完成", en: "Where the person must file or attend, that stays with you" },
    ],
    [
      { hant: "跟進與補件", hans: "跟进与补件", en: "Follow-up" },
      { hant: "每次往來的記錄，以及下一個要做的事", hans: "每次往来的记录，以及下一个要做的事", en: "A record of each exchange and the next action" },
      { hant: "當局通知一到，當天更新", hans: "当局通知一到，当天更新", en: "Updated the day an authority notice arrives" },
    ],
    [
      { hant: "結果與後續", hans: "结果与后续", en: "Outcome and after" },
      { hant: "結果說明；獲批後接上經營記錄與 90／60 天節點提醒", hans: "结果说明；获批后接上经营记录与 90／60 天节点提醒", en: "An explanation of the outcome; after approval, the operating record and the 90 and 60 day reminders" },
      { hant: "結果由當局決定，我們不承諾", hans: "结果由当局决定，我们不承诺", en: "The authority decides; we do not promise an outcome" },
    ],
  ]
    .map(([title, gain, note], i) => {
      const no = String(i + 1).padStart(2, "0");
      return `<tr><td>${no}　${esc(tx(lang, title))}</td><td>${esc(tx(lang, gain))}</td><td>${esc(tx(lang, note))}</td></tr>`;
    })
    .join("");

  // 「是／不是」对照：直接取自已交付给 A-C-01 的计划书第一节，脱敏后用作对客说明。
  const planCompare = [
    [
      { hant: "按你的實際情況寫的作業計劃", hans: "按你的实际情况写的作业计划", en: "A working plan written from your actual situation" },
      { hant: "法律、稅務、會計意見", hans: "法律、税务、会计意见", en: "Legal, tax or accounting advice" },
    ],
    [
      { hant: "可以按實際情況修改的草案", hans: "可以按实际情况修改的草案", en: "A draft you can change as facts change" },
      { hant: "任何審批結果的承諾", hans: "任何审批结果的承诺", en: "Any promise about an approval" },
    ],
    [
      { hant: "與法定事項、文件歸檔配套的路徑", hans: "与法定事项、文件归档配套的路径", en: "A route that fits the statutory items and the filing" },
      { hant: "代替你決策或簽字", hans: "代替你决策或签字", en: "Making your decisions or signing for you" },
    ],
  ]
    .map(([yes, no]) => `<tr><td>${esc(tx(lang, yes))}</td><td>${esc(tx(lang, no))}</td></tr>`)
    .join("");
  const accuracyCards = [
    [
      { hant: "鏈到官方原件", hans: "链到官方原件", en: "Links to the original" },
      { hant: "每個政策頁都附官方連結，你可以自己逐條對照，不必只信我們的摘要。", hans: "每个政策页都附官方链接，你可以自己逐条对照，不必只信我们的摘要。", en: "Every policy page links to the official source, so you can check each point yourself instead of trusting our summary." },
    ],
    [
      { hant: "標明資料整理日期", hans: "标明资料整理日期", en: "A dated compilation" },
      { hant: "每頁寫明資料整理日期；政策有變動時，以官方頁面當日內容為準。", hans: "每页写明资料整理日期；政策有变动时，以官方页面当日内容为准。", en: "Each page states the date the material was compiled; where a policy has changed, the official page of the day prevails." },
    ],
    [
      { hant: "兩人交叉核對", hans: "两人交叉核对", en: "Two pairs of eyes" },
      { hant: "交付給你的材料，由兩個人分別核對後才交出去。", hans: "交付给你的材料，由两个人分别核对后才交出去。", en: "Anything handed to you has been checked by two people before it leaves." },
    ],
    [
      { hant: "不寫保證", hans: "不写保证", en: "No promises" },
      { hant: "不寫「保證獲批」，也不把單一個案寫成可以複製的結果。審批由當局決定。", hans: "不写「保证获批」，也不把单一个案写成可以复制的结果。审批由当局决定。", en: "We do not promise an approval, and we do not turn one case into a repeatable result. The authority decides." },
    ],
  ]
    .map(([t, b]) => `<article class="card is-animate"><h3>${esc(tx(lang, t))}</h3><p>${esc(tx(lang, b))}</p></article>`)
    .join("");

  const updateCards = [
    [
      { hant: "材料進度", hans: "材料进度", en: "Paper progress" },
      { hant: "材料有變動就更新，不用你來問。", hans: "材料有变动就更新，不用你来问。", en: "Updated when the papers change; you do not have to ask." },
    ],
    [
      { hant: "節點提醒", hans: "节点提醒", en: "Date reminders" },
      { hant: "續簽前 90、60 天各提醒一次，並附上要準備的東西。", hans: "续签前 90、60 天各提醒一次，并附上要准备的东西。", en: "One reminder at 90 days and one at 60 days before an extension, each with the list of what to prepare." },
    ],
    [
      { hant: "政策變動", hans: "政策变动", en: "Policy changes" },
      { hant: "與你相關的政策有變更時，我們主動告知，不等你發現。", hans: "与你相关的政策有变更时，我们主动告知，不等你发现。", en: "When a policy that affects you changes, we tell you first rather than waiting for you to find it." },
    ],
    [
      { hant: "溝通渠道", hans: "沟通渠道", en: "How to reach us" },
      { hant: "WhatsApp 或 office@harthelm.com；一般查詢在一個工作日內回覆。", hans: "WhatsApp 或 office@harthelm.com；一般查询在一个工作日内回复。", en: "WhatsApp or office@harthelm.com; general enquiries are answered within one working day." },
    ],
  ]
    .map(([t, b]) => `<article class="card is-animate"><h3>${esc(tx(lang, t))}</h3><p>${esc(tx(lang, b))}</p></article>`)
    .join("");

  const body = `${wideHead(lang, t(lang, "proc.kicker"), t(lang, "proc.title"), esc(t(lang, "proc.lead")))}
  <section class="section section-ivory" id="service-line">
    <div class="wrap">
      <h2>${esc(t(lang, "proc.lineTitle"))}</h2>
      ${line}
      <p class="intro" style="margin-top:22px">${esc(t(lang, "life.caveat"))}</p>
    </div>
  </section>
  <section class="section section-paper" id="delivery-steps">
    <div class="wrap">
      <h2>${esc(t(lang, "proc.journeyTitle"))}</h2>
      <p class="intro">${esc(t(lang, "proc.journeyLead"))}</p>
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>${esc(t(lang, "proc.col.code"))}</th><th>${esc(t(lang, "proc.col.status"))}</th><th>${esc(t(lang, "proc.col.next"))}</th></tr></thead>
          <tbody>${deliverySteps}</tbody>
        </table>
      </div>
    </div>
  </section>
  <section class="section section-ivory" id="what-it-is">
    <div class="wrap">
      <h2>${esc(t(lang, "proc.planTitle"))}</h2>
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>${esc(t(lang, "proc.planYes"))}</th><th>${esc(t(lang, "proc.planNo"))}</th></tr></thead>
          <tbody>${planCompare}</tbody>
        </table>
      </div>
    </div>
  </section>
  <section class="section section-ivory" id="accuracy">
    <div class="wrap">
      <h2>${esc(t(lang, "proc.accTitle"))}</h2>
      <p class="intro">${esc(t(lang, "proc.accLead"))}</p>
      <div class="cards-4">${accuracyCards}</div>
    </div>
  </section>
  <section class="section section-paper" id="updates">
    <div class="wrap">
      <h2>${esc(t(lang, "proc.updTitle"))}</h2>
      <p class="intro">${esc(t(lang, "proc.updLead"))}</p>
      <div class="cards-4">${updateCards}</div>
    </div>
  </section>`;
  return shell(lang, "process/index.html", "HARTHELM · " + t(lang, "proc.title"), t(lang, "proc.lead"), body);
}

function insights(lang) {
  const blocks = POLICIES.map((policy) => {
    const points = policy.points.map((point) => `<li>${esc(tx(lang, point))}</li>`).join("");
    const links = policy.links.length
      ? `<ul class="link-list">${policy.links.map((link) => `<li><a href="${esc(link.href)}" rel="noopener">${esc(tx(lang, link.label))}</a></li>`).join("")}</ul>`
      : "";
    const extra = policy.id === "asmtp"
      ? `<p><a href="${esc(urlFor(lang, "asmtp/index.html"))}">${esc(t(lang, "full"))}</a></p>`
      : policy.id === "iang"
        ? `<p><a href="${esc(urlFor(lang, "iang/index.html"))}">${esc(t(lang, "full"))}</a></p>`
        : "";
    return `<article class="policy is-animate" id="${policy.id}">
      <h2>${esc(tx(lang, policy.title))}</h2>
      <p class="muted">${esc(t(lang, "ins.checked"))} ${esc(t(lang, "notLegal"))}</p>
      <ul>${points}</ul>
      ${links}
      ${extra}
    </article>`;
  }).join("");
  const body = `${pageHead(lang, t(lang, "ins.title"), esc(t(lang, "ins.lead")))}
  <article class="prose"><div class="wrap-s">${blocks}</div></article>`;
  return shell(lang, "insights/index.html", "HARTHELM · " + t(lang, "ins.title"), t(lang, "ins.lead"), body);
}

function cases(lang) {
  const blocks = CASES.map((item) => {
    return `<article class="policy is-animate" id="${item.id}">
      <h2>${esc(tx(lang, item.title))}</h2>
      <h3>${esc(t(lang, "cases.bg"))}</h3><p>${esc(tx(lang, item.background))}</p>
      <h3>${esc(t(lang, "cases.diff"))}</h3><p>${esc(tx(lang, item.difficulty))}</p>
      <h3>${esc(t(lang, "cases.how"))}</h3><p>${esc(tx(lang, item.handling))}</p>
      <h3>${esc(t(lang, "cases.result"))}</h3><p>${esc(tx(lang, item.outcome))}</p>
    </article>`;
  }).join("");
  const body = `${pageHead(lang, t(lang, "cases.title"), esc(t(lang, "cases.lead")))}
  <article class="prose"><div class="wrap-s">
    <p class="notice">${esc(t(lang, "cases.dates"))}</p>
    ${blocks}
    <p><a href="${esc(urlFor(lang, "case.html"))}">${esc(t(lang, "scene.legacy"))}</a></p>
  </div></article>`;
  return shell(lang, "cases.html", "HARTHELM · " + t(lang, "cases.title"), t(lang, "cases.lead"), body);
}

function schemePage(lang, route, titleKey, policyId, paras) {
  const policy = POLICIES.find((item) => item.id === policyId);
  const points = policy.points.map((point) => `<li>${esc(tx(lang, point))}</li>`).join("");
  const links = policy.links.map((link) => `<li><a href="${esc(link.href)}" rel="noopener">${esc(tx(lang, link.label))}</a></li>`).join("");
  const extra = paras.slice(1).map((p) => `<p>${esc(tx(lang, p))}</p>`).join("");
  const label = RENEWAL_DIAGNOSIS_LABEL[lang];
  const body = `${pageHead(lang, t(lang, titleKey), esc(tx(lang, paras[0])))}
  <article class="prose"><div class="wrap-s">
    ${extra}
    <h2>${esc(t(lang, "more"))}</h2>
    <p class="muted">${esc(t(lang, "ins.checked"))}</p>
    <ul>${points}</ul>
    <ul class="link-list">${links}</ul>
    <p><a class="btn btn-line" href="${esc(urlFor(lang, "index.html"))}#diagnosis">${esc(label)}</a>
    <a class="btn btn-line" href="mailto:office@harthelm.com">office@harthelm.com</a></p>
  </div></article>`;
  return shell(lang, route, "HARTHELM · " + t(lang, titleKey), tx(lang, paras[0]), body);
}


/** 2026-12-10 核心產品聚焦（Kevin 選 A）：/asmtp/ 三語改為跳轉到同語言服務頁，原頁面內容只保留在原版備份。 */
const REDIRECT_TEXT = {
  hant: { title: "HARTHELM · 服務", text: "本計劃不在我方服務範圍。如需了解現有服務，請見服務頁。", link: "前往服務頁" },
  hans: { title: "HARTHELM · 服务", text: "本计划不在我方服务范围。如需了解现有服务，请见服务页。", link: "前往服务页" },
  en: { title: "HARTHELM · Services", text: "This scheme is not within our service scope. For our current services, please see the Services page.", link: "Go to Our Services" },
};

function redirectToServices(lang) {
  const meta = LANGS.find((item) => item.id === lang);
  const target = urlFor(lang, "services/index.html");
  const t = REDIRECT_TEXT[lang];
  return `<!DOCTYPE html>
<html lang="${meta.html}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t.title}</title>
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="${SITE_ORIGIN}${target}">
<meta http-equiv="refresh" content="0; url=${target}">
<link rel="icon" href="/assets/favicon.ico" sizes="any">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
<link rel="stylesheet" href="/assets/site.css">
<script>location.replace("${target}");</script>
</head>
<body>
<main class="wrap-s" style="padding:3rem 1.25rem">
  <p>${t.text} <a href="${target}">${t.link}</a></p>
</main>
</body>
</html>
`;
}

const IANG_PARAS = [
  {
    hant: "IANG 是非本地畢業生留港或回港就業的安排，不是學生簽證本身。在港讀全日制、經本地評審的學士或更高課程，和畢業後的這項安排，是前後兩段。入學、甚至畢業，都不等於已經取得可定居的香港身份。",
    hans: "IANG 是非本地毕业生留港或回港就业的安排，不是学生签证本身。在港读全日制、经本地评审的学士或更高课程，和毕业后的这项安排，是前后两段。入学、甚至毕业，都不等于已经取得可定居的香港身份。",
    en: "IANG is the arrangement for non-local graduates to stay or return for employment. It is not the student visa. Full-time locally accredited study at bachelor level or above, and this arrangement after graduation, are two stages. Starting the course, or even graduating, is not the same as already holding a Hong Kong status that allows settlement.",
  },
  {
    hant: "畢業後六個月內提出的應屆申請，一般無須先有聘書，首次通常是 24 個月。過了這個時間再申請，通常要已經獲聘，職位和薪酬要符合規定。其後的延長逗留，同樣要已經獲聘。合資格的大灣區校園等其他情形，以入境處頁面為準。",
    hans: "毕业后六个月内提出的应届申请，一般无须先有聘书，首次通常是 24 个月。过了这个时间再申请，通常要已经获聘，职位和薪酬要符合规定。其后的延长逗留，同样要已经获聘。合资格的大湾区校园等其他情形，以入境处页面为准。",
    en: "A fresh application filed within six months of graduation generally does not need an offer first, and the first permission is usually 24 months. After that window, an application generally needs employment already in place, with the post and pay meeting the rules. A later extension of stay also requires employment. Other cases, including eligible Greater Bay Area campuses, follow the Immigration page.",
  },
  {
    hant: "家屬不是隨入學自動取得身份，受養人申請須符合當時政策。現有免費自測不包含 IANG。空窗期的公司與辦公室支持，見首頁的服務場景，結果仍由入境處決定。",
    hans: "家属不是随入学自动取得身份，受养人申请须符合当时政策。现有免费自测不包含 IANG。空窗期的公司与办公室支持，见首页的服务场景，结果仍由入境处决定。",
    en: "Family members do not receive a status automatically because someone starts a course. A dependant application has to meet the policy then in force. The free self-check does not include IANG. Company and office support during a gap is described in the service scenes on the home page. The outcome is still for Immigration.",
  },
];

const LEGAL = [
  {
    h2: { hant: "我們是誰", hans: "我们是谁", en: "Who we are" },
    p: [
      {
        hant: "本網站由 HARTHELM 營運（下稱「我們」；HARTHELM 為品牌名稱）。個人資料主任（亦為新加坡《個人資料保護法》下的資料保護主任）的業務聯絡是 office@harthelm.com。對外電郵只使用這個地址。",
        hans: "本网站由 HARTHELM 运营（下称「我们」；HARTHELM 为品牌名称）。个人资料主任（亦为新加坡《个人资料保护法》下的数据保护主任）的业务联络是 office@harthelm.com。对外电邮只使用这个地址。",
        en: "This website is operated under the HARTHELM brand (“we”). The business contact for the personal data officer, who is also the data protection officer under Singapore’s Personal Data Protection Act, is office@harthelm.com. That is the only email we use publicly.",
      },
    ],
  },
  {
    h2: { hant: "資訊的性質", hans: "资讯的性质", en: "What the information is" },
    p: [
      {
        hant: "網站內容是一般資料，供閱讀用，不是法律意見，也不是香港入境事務處、人才辦、新加坡人力部或其他機關的官方文本。政策要點有整理日期，並鏈到當時所記的官方頁面。你作決定前應核對當日官網，或向合資格的顧問查詢你自己的情況。",
        hans: "网站内容是一般资料，供阅读用，不是法律意见，也不是香港入境事务处、人才办、新加坡人力部或其他机关的官方文本。政策要点有整理日期，并链到当时所记的官方页面。你作决定前应核对当日官网，或向合资格的顾问查询你自己的情况。",
        en: "The site is general information for reading. It is not legal advice, and it is not an official text of Hong Kong Immigration, Hong Kong Talent Engage, Singapore MOM, or any other authority. Policy notes carry a compilation date and link to the official page recorded then. Before you decide, check the official page that day, or ask a qualified adviser about your own facts.",
      },
      {
        hant: "本頁不排除或限制適用法律不允許排除或限制的責任，包括但不限於香港《管制免責條款條例》（第 71 章）就疏忽引致死亡或人身傷害不得排除的責任，以及該條例與新加坡 Unfair Contract Terms Act 1977 要求須符合合理性的責任限制；亦不影響你作為消費者依法享有的權利。",
        hans: "本页不排除或限制适用法律不允许排除或限制的责任，包括但不限于香港《管制免责条款条例》（第 71 章）就疏忽引致死亡或人身伤害不得排除的责任，以及该条例与新加坡 Unfair Contract Terms Act 1977 要求须符合合理性的责任限制；亦不影响你作为消费者依法享有的权利。",
        en: "This page does not exclude or limit any liability that applicable law does not allow to be excluded or limited, including liability for death or personal injury caused by negligence, which cannot be excluded under Hong Kong’s Control of Exemption Clauses Ordinance (Cap. 71), and limits of liability that must satisfy the reasonableness test under that Ordinance and under Singapore’s Unfair Contract Terms Act 1977. It does not affect rights you have as a consumer.",
      },
    ],
  },
  {
    h2: { hant: "不承諾結果", hans: "不承诺结果", en: "No outcome is promised" },
    p: [
      {
        hant: "任何簽證、准證、逗留、延期、定居或永久居民申請，都由有關當局酌情決定。符合公開條件也不表示必然受理或批准。個別結果不同。本站不寫申請結果的比例，也不把個案間隔寫成時限。",
        hans: "任何签证、准证、逗留、延期、定居或永久居民申请，都由有关当局酌情决定。符合公开条件也不表示必然受理或批准。个别结果不同。本站不写申请结果的比例，也不把个案间隔写成时限。",
        en: "Any visa, pass, stay, extension, settlement, or right-of-abode application is decided by the authority, at its discretion. Meeting a published condition does not mean the application will be accepted or approved. Individual outcomes differ. This site does not publish how often applications succeed, and it does not turn one case’s interval into a timetable.",
      },
      {
        hant: "案例頁只有四則已脫敏的公開資料整理。服務場景是服務範圍的例子，不是具名客戶的結果。累計接觸與服務個案 1000 餘個（不以獲批計）。除此之外，本站不用其他個案數字。",
        hans: "案例页只有四则已脱敏的公开资料整理。服务场景是服务范围的例子，不是具名客户的结果。累计接触与服务个案 1000 余个（不以获批计）。除此之外，本站不用其他个案数字。",
        en: "The cases page has four desensitised notes from material already published. The service scenes are examples of scope, not named clients’ results. The only case count used is: more than 1,000 cases we have come into contact with or served (not counted by approvals).",
      },
    ],
  },
  {
    h2: { hant: "個人資料", hans: "个人资料", en: "Personal data" },
    p: [
      {
        hant: "你發電郵到 office@harthelm.com，或經本站的 WhatsApp 連結聯絡我們時，我們會收到你主動提供的資料，包括電郵地址、WhatsApp 號碼和訊息文字。我們只用這些資料回覆和跟進你提出的事項。我們不出售個人資料。",
        hans: "你发电邮到 office@harthelm.com，或经本站的 WhatsApp 连结联络我们时，我们会收到你主动提供的资料，包括电邮地址、WhatsApp 号码和讯息文字。我们只用这些资料回复和跟进你提出的事项。我们不出售个人资料。",
        en: "If you email office@harthelm.com, or contact us through the WhatsApp link on this site, we receive what you choose to send, including your email address, WhatsApp number, and the text of the message. We use it only to reply and to follow up the matter you raised. We do not sell personal data.",
      },
      {
        hant: "本站由 GitHub Pages 托管。托管方可為保安目的記錄訪客的 IP 地址等技術資料。本頁載入 Google Fonts 時，你的瀏覽器會向 Google 傳送 IP 地址和瀏覽器資訊。這些服務的伺服器可能位於香港及新加坡以外。我們位於香港。",
        hans: "本站由 GitHub Pages 托管。托管方可为保安目的记录访客的 IP 地址等技术资料。本页载入 Google Fonts 时，你的浏览器会向 Google 传送 IP 地址和浏览器信息。这些服务的服务器可能位于香港及新加坡以外。我们位于香港。",
        en: "This site is hosted on GitHub Pages. The host may log a visitor’s IP address and similar technical data for security. When this page loads Google Fonts, your browser sends your IP address and browser information to Google. Those services’ servers may be outside Hong Kong and Singapore. We are in Hong Kong.",
      },
      {
        hant: "經 WhatsApp 聯絡時，相關資料由 WhatsApp／Meta 按其公開條款和私隱政策處理，並可能被轉移到香港以外。GitHub、Google 與 WhatsApp／Meta 按其公開條款處理資料；我們沒有與它們另行訂立資料處理協議。",
        hans: "经 WhatsApp 联络时，相关资料由 WhatsApp／Meta 按其公开条款和隐私政策处理，并可能被转移到香港以外。GitHub、Google 与 WhatsApp／Meta 按其公开条款处理资料；我们没有与它们另行订立资料处理协议。",
        en: "If you contact us on WhatsApp, WhatsApp / Meta processes the related data under its published terms and privacy policy, and the data may be transferred outside Hong Kong. GitHub, Google, and WhatsApp / Meta process data under their published terms. We have not entered into a separate data-processing agreement with them.",
      },
      {
        hant: "個人資料依香港《個人資料（私隱）條例》（第 486 章）處理。如涉及新加坡的個人資料，亦按新加坡《個人資料保護法》（Personal Data Protection Act 2012）處理。",
        hans: "个人资料依香港《个人资料（私隐）条例》（第 486 章）处理。如涉及新加坡的个人资料，亦按新加坡《个人资料保护法》（Personal Data Protection Act 2012）处理。",
        en: "Personal data is handled under Hong Kong’s Personal Data (Privacy) Ordinance (Cap. 486). Where it relates to Singapore, it is also handled under Singapore’s Personal Data Protection Act 2012.",
      },
      {
        hant: "你可以電郵 office@harthelm.com 撤回同意。我們會告知撤回的後果，並停止相關處理。撤回後，我們可能無法繼續回覆該項查詢或提供相關服務。撤回不影響撤回前已經進行的處理。",
        hans: "你可以电邮 office@harthelm.com 撤回同意。我们会告知撤回的后果，并停止相关处理。撤回后，我们可能无法继续回复该项查询或提供相关服务。撤回不影响撤回前已经进行的处理。",
        en: "You may withdraw consent by emailing office@harthelm.com. We will tell you the consequences and stop the processing that depends on that consent. After withdrawal, we may be unable to continue replying to that enquiry or providing the related service. Withdrawal does not affect processing already carried out.",
      },
      {
        hant: "查閱或改正，請電郵 office@harthelm.com，寫明姓名和要求，由個人資料主任（兼資料保護主任）處理。請不要在電郵中附上密碼、完整銀行帳號或身份證明文件圖像。",
        hans: "查阅或改正，请电邮 office@harthelm.com，写明姓名和要求，由个人资料主任（兼资料保护主任）处理。请不要在电邮中附上密码、完整银行账号或身份证明文件图像。",
        en: "To ask for access or correction, email office@harthelm.com, and state your name and what you are asking for. The personal data officer, who is also the data protection officer, handles that request. Do not attach passwords, full bank-account numbers, or images of identity documents.",
      },
      {
        hant: "在香港，查閱資料要求按《個人資料（私隱）條例》第 18 條提出，一般在收到後 40 日內依從（第 19(1) 條）；改正按第 22(1) 條。如需收費，我們會事先告知金額。在新加坡，你可以查閱我們持有的你的個人資料，以及過去一年的使用或披露方式（Personal Data Protection Act 第 21 條），要求更正（第 22 條），並按第 16 條撤回同意。",
        hans: "在香港，查阅资料要求按《个人资料（私隐）条例》第 18 条提出，一般在收到后 40 日内依从（第 19(1) 条）；改正按第 22(1) 条。如需收费，我们会事先告知金额。在新加坡，你可以查阅我们持有的你的个人资料，以及过去一年的使用或披露方式（Personal Data Protection Act 第 21 条），要求更正（第 22 条），并按第 16 条撤回同意。",
        en: "In Hong Kong, a data-access request is made under section 18 of the Personal Data (Privacy) Ordinance and is generally complied with within 40 days after it is received (section 19(1)). A correction request is made under section 22(1). If a fee is charged, we tell you the amount first. In Singapore, you may ask to be told what personal data of yours we hold and how it was used or disclosed in the past year (section 21 of the Personal Data Protection Act), ask for a correction (section 22), and withdraw consent (section 16).",
      },
      {
        hant: "尚未簽約的查詢資料，自最後一次聯絡起保存 24 個月，然後刪除。已簽約客戶的資料在服務期內保存，並在服務結束後再保存 7 年，包括為符合香港《公司條例》（第 622 章）第 377 條對會計記錄的保存要求。法律另有要求，或資料涉及未了結的查詢、投訴或爭議的，保存至相關事項完結。資料不再為使用目的所需時，我們會採取切實可行的步驟刪除。",
        hans: "尚未签约的查询资料，自最后一次联络起保存 24 个月，然后删除。已签约客户的资料在服务期内保存，并在服务结束后再保存 7 年，包括为符合香港《公司条例》（第 622 章）第 377 条对会计记录的保存要求。法律另有要求，或资料涉及未了结的查询、投诉或争议的，保存至相关事项完结。资料不再为使用目的所需时，我们会采取切实可行的步骤删除。",
        en: "Enquiry data from people who do not sign is kept for 24 months from the last contact, and then deleted. A client’s data is kept during the service and for 7 years after it ends, including to meet the accounting-record period in section 377 of Hong Kong’s Companies Ordinance (Cap. 622). It is kept longer where the law requires, or while an enquiry, complaint, or dispute is still open, until that matter ends. When the data is no longer needed for the purpose, we take practicable steps to delete it.",
      },
      {
        hant: "除非你另行同意，我們不會把你為查詢而提供的姓名和聯絡方式用於發送服務資訊或其他直接促銷，也不會把該等資料提供給其他機構作直接促銷。如日後擬作此用途，會事先按香港《個人資料（私隱）條例》第 6A 部（第 35C 條、第 35E 條）告知並取得同意。你可以隨時電郵 office@harthelm.com 要求停止，我們不收費。",
        hans: "除非你另行同意，我们不会把你为查询而提供的姓名和联络方式用于发送服务信息或其他直接促销，也不会把该等资料提供给其他机构作直接促销。如日后拟作此用途，会事先按香港《个人资料（私隐）条例》第 6A 部（第 35C 条、第 35E 条）告知并取得同意。你可以随时电邮 office@harthelm.com 要求停止，我们不收费。",
        en: "Unless you give a separate consent, we do not use the name and contact details you gave for an enquiry to send service information or other direct marketing, and we do not provide that data to anyone else for direct marketing. If we later propose to do so, we will first inform you and obtain consent under Part 6A of the Personal Data (Privacy) Ordinance (sections 35C and 35E). You may email office@harthelm.com at any time and ask us to stop. There is no charge.",
      },
      {
        hant: "如發生影響你個人資料的外泄，我們會盡快評估並採取補救。香港《個人資料（私隱）條例》沒有法定的外泄通報期限。如屬新加坡《個人資料保護法》第 26C 條、第 26D 條須通報的情形，我們會在評估後 3 個公曆日內通知新加坡個人資料保護委員會，並在法律要求時通知受影響的人。",
        hans: "如发生影响你个人资料的外泄，我们会尽快评估并采取补救。香港《个人资料（私隐）条例》没有法定的外泄通报期限。如属新加坡《个人资料保护法》第 26C 条、第 26D 条须通报的情形，我们会在评估后 3 个公历日内通知新加坡个人资料保护委员会，并在法律要求时通知受影响的人。",
        en: "If personal data about you is breached, we assess it and take remedial steps promptly. Hong Kong’s Personal Data (Privacy) Ordinance sets no statutory deadline for notifying a breach. Where Singapore’s Personal Data Protection Act, sections 26C and 26D, requires notification, we notify the Personal Data Protection Commission within 3 calendar days after the assessment, and we notify affected individuals when the law requires it.",
      },
      {
        hant: "準備度自測在你的瀏覽器內運行。按該頁自己的說明，它不要求上傳證件原件；若你勾選在本機保存進度，資料留在你的瀏覽器。該工具不是入境處或人力部的系統。",
        hans: "准备度自测在你的浏览器内运行。按该页自己的说明，它不要求上传证件原件；若你勾选在本机保存进度，资料留在你的浏览器。该工具不是入境处或人力部的系统。",
        en: "The readiness self-check runs in your browser. On its own page, it does not ask you to upload original identity documents. If you choose to save progress on the device, that stays in your browser. The tool is not an Immigration or MOM system.",
      },
      {
        hant: "已合作客戶如使用經營看板，會在開通時另行獲提供一份客戶版資料聲明。該聲明只適用於其所寫的看板服務，不取代本頁；本頁也不取代該聲明。",
        hans: "已合作客户如使用经营看板，会在开通时另行获提供一份客户版资料声明。该声明只适用于其所写的看板服务，不取代本页；本页也不取代该声明。",
        en: "Engaged clients who use an operating board are given a separate customer data statement when the board is opened. That statement applies only to the board service it describes. It does not replace this page, and this page does not replace it.",
      },
    ],
  },
  {
    h2: { hant: "外部連結", hans: "外部连结", en: "External links" },
    p: [
      {
        hant: "鏈到政府或其他機構的頁面後，內容由該機構負責。",
        hans: "链到政府或其他机构的页面后，内容由该机构负责。",
        en: "After a link leaves this site for a government or other organisation, that organisation is responsible for the page.",
      },
    ],
  },
  {
    h2: { hant: "文本", hans: "文本", en: "Text" },
    p: [
      {
        hant: "本聲明以繁體中文、簡體中文和英文一併發布。三種文本具同等效力。若含義有衝突，以繁體中文為準。生效日期：2026-11-10。",
        hans: "本声明以繁体中文、简体中文和英文一并发布。三种文本具同等效力。若含义有冲突，以繁体中文为准。生效日期：2026-11-10。",
        en: "This notice is published in Traditional Chinese, Simplified Chinese, and English together. The three texts have equal force. If they conflict, the Traditional Chinese text prevails. Effective date: 2026-11-10.",
      },
    ],
  },
];

function legal(lang) {
  const blocks = LEGAL.map((section) => {
    const paras = section.p.map((p) => `<p>${esc(tx(lang, p))}</p>`).join("");
    return `<h2>${esc(tx(lang, section.h2))}</h2>${paras}`;
  }).join("");
  const effective = tx(lang, {
    hant: "生效日期：2026-11-10",
    hans: "生效日期：2026-11-10",
    en: "Effective date: 2026-11-10",
  });
  const body = `${pageHead(lang, t(lang, "legal.title"), esc(effective))}
  <article class="prose"><div class="wrap-s">${blocks}</div></article>`;
  const desc = tx(lang, {
    hant: "本聲明以繁體中文、簡體中文和英文一併發布。三種文本具同等效力。若含義有衝突，以繁體中文為準。生效日期：2026-11-10。",
    hans: "本声明以繁体中文、简体中文和英文一并发布。三种文本具同等效力。若含义有冲突，以繁体中文为准。生效日期：2026-11-10。",
    en: "This notice is published in Traditional Chinese, Simplified Chinese, and English together. The three texts have equal force. If they conflict, the Traditional Chinese text prevails. Effective date: 2026-11-10.",
  });
  return shell(lang, "legal/index.html", "HARTHELM · " + t(lang, "legal.title"), desc, body, { legal: true });
}

function boardStatement(lang) {
  const body = `${pageHead(lang, t(lang, "board.title"), esc(t(lang, "board.body")))}
  <article class="prose"><div class="wrap-s">
    <p>Email <a href="mailto:${EMAIL}">${EMAIL}</a></p>
  </div></article>`;
  return shell(lang, "legal/board-statement/index.html", "HARTHELM · " + t(lang, "board.title"), t(lang, "board.body"), body, { legal: true });
}

function b2bPage(lang) {
  const cards = [1, 2, 3, 4, 5, 6].map((n) => {
    return `<article class="card is-animate"><h3>${esc(t(lang, "b2b.c" + n + "t"))}</h3><p>${esc(t(lang, "b2b.c" + n + "b"))}</p></article>`;
  }).join("");
  const body = `${pageHead(lang, t(lang, "b2b.title"), esc(t(lang, "b2b.body")))}
  <article class="prose"><div class="wrap">
    <h2>${esc(t(lang, "b2b.why"))}</h2>
    <div class="cards-3">${cards}</div>
    <div class="band" style="margin-top:36px">
      <div>
        <strong>${esc(t(lang, "b2b.invite"))}</strong>
        <p>${esc(t(lang, "b2b.orEmail"))} <a href="mailto:${EMAIL}">${EMAIL}</a></p>
      </div>
      <a class="btn btn-gold" href="https://wa.me/${PHONE_WA}" target="_blank" rel="noopener">${esc(t(lang, "b2b.wa"))}</a>
    </div>
  </div></article>`;
  return shell(lang, "b2b.html", "HARTHELM · " + t(lang, "b2b.title"), t(lang, "b2b.body"), body);
}

function scenesPage(lang) {
  const block = (id) => `<article class="policy is-animate" id="scene-${id}">
      <p class="muted">${esc(t(lang, "scenesPage." + id + ".tag"))}</p>
      <h2>${esc(t(lang, "scenesPage." + id + ".title"))}</h2>
      <h3>${esc(t(lang, "scenesPage.bg"))}</h3><p>${esc(t(lang, "scenesPage." + id + ".bg"))}</p>
      <h3>${esc(t(lang, "scenesPage.act"))}</h3><p>${esc(t(lang, "scenesPage." + id + ".act"))}</p>
      <h3>${esc(t(lang, "scenesPage.out"))}</h3><p>${esc(t(lang, "scenesPage." + id + ".out"))}</p>
    </article>`;
  const body = `${pageHead(lang, t(lang, "foot.scenes"), esc(t(lang, "scenesPage.lead")))}
  <article class="prose"><div class="wrap-s">
    ${block("a")}${block("b")}${block("c")}
    <p class="notice">${esc(t(lang, "scenesPage.after"))}</p>
    <p><a class="btn btn-line" href="${esc(urlFor(lang, "index.html"))}#diagnosis">${esc(t(lang, "scenesPage.cta"))}</a></p>
  </div></article>`;
  return shell(lang, "case.html", "HARTHELM · " + t(lang, "foot.scenes"), t(lang, "scenesPage.lead"), body);
}

function selfcheckBody() {
  return `<div class="selfcheck-app">
    <div class="wrap">
    <div class="topbar">
      <div class="brand">HARTHELM <span>准备度自测</span></div>
      <div class="badge">离线本地 · 非官方系统 · 无留资</div>
    </div>

    <div class="hero">
      <h1>高才通 / 优才 / 新加坡 EP 资料准备度自测</h1>
      <p>勾选「有 / 无 / 已过期 / 不适用」，本机生成缺失清单与准备度描述。不评分、不报价、不承诺获批。</p>
    </div>

    <div class="notice">
      本工具由 HARTHELM 提供，仅供资料整理参考，不构成法律意见，亦非香港入境事务处、人才办、新加坡 MOM 或其他机关的官方系统或标准。清单以当日官网为准。
    </div>

    <div class="notice" style="margin-top:12px">
      想离线使用？<a href="HARTHELM-selfcheck-offline-v1.2.zip" download>下载离线包（zip）</a>，解压后用浏览器打开 index.html 即可，无需联网。
    </div>

    <section id="step-home" class="card">
      <h2>选择身份入口</h2>
      <p class="sub">三选一进入；答卷可选保存在本机浏览器，默认不外传。</p>
      <div class="grid-3">
        <button type="button" class="entry-btn" data-type="ttps">
          <strong>高才通 TTPS</strong>
          <small>含人才办问卷、首次入境标签说明</small>
        </button>
        <button type="button" class="entry-btn" data-type="qmas">
          <strong>优才 QMAS</strong>
          <small>申请 / 原则批 / 续签资料自检</small>
        </button>
        <button type="button" class="entry-btn" data-type="ep">
          <strong>新加坡 EP</strong>
          <small>Employment Pass 申请或更新自检</small>
        </button>
      </div>
      <div class="actions" style="margin-top:16px">
        <label class="toolbar-note">
          <input type="checkbox" id="saveLocal" /> 在本机保存进度（localStorage，不上传）
        </label>
        <button type="button" class="btn btn-danger-ghost" id="btn-clear">清除本机答卷</button>
      </div>
    </section>

    <section id="step-form" class="hidden">
      <div class="card">
        <h2 id="form-title">资料自检</h2>
        <p class="sub" id="form-blurb"></p>
        <div id="entry-fields"></div>
        <div id="expiry-fields"></div>
        <div class="actions">
          <button type="button" class="btn btn-ghost" id="btn-back-home">返回入口</button>
        </div>
      </div>

      <div class="card">
        <h2>个人资料清单</h2>
        <p class="sub">必检项影响准备度描述；选检项只进入「可按情况补充」。</p>
        <div id="personal-list"></div>
      </div>

      <div class="card hidden" id="company-card">
        <h2>公司 / 雇主资料清单</h2>
        <p class="sub">仅当入口选择「已有公司 / 雇主」时展开。请勿填写账号、薪金等敏感数字。</p>
        <div id="company-list"></div>
      </div>

      <div class="actions">
        <button type="button" class="btn btn-primary" id="btn-eval">生成缺失清单与准备度</button>
      </div>
    </section>

    <section id="step-result" class="hidden">
      <div class="card">
        <h2>自测结果</h2>
        <p class="sub" id="result-meta"></p>
        <div id="result-tier" class="result-tier tier-gaps"></div>

        <div class="section-title">建议优先补齐</div>
        <ul class="miss-list" id="miss-priority"></ul>

        <div class="section-title">可按情况补充</div>
        <ul class="miss-list" id="miss-optional"></ul>

        <div class="actions">
          <button type="button" class="btn btn-ghost" id="btn-back-form">返回修改勾选</button>
          <button type="button" class="btn btn-primary" onclick="window.print()">打印 / 另存为 PDF</button>
        </div>
      </div>
    </section>

    <footer class="footer">本自测表由 HARTHELM 提供，结果仅供参考，不构成法律或移民意见，政策以官方公布为准。
本工具亦非香港入境事务处、人才办、新加坡 MOM 或其他机关之官方系统或标准。
不收集您的邮箱、电话或证件号码；答卷默认仅存于本机。
请勿将本结果理解为获批承诺、通过率或报价依据。
资料清单更新日期：2026-10-23</footer>
    </div>
  </div>`;
}

function selfcheckPage() {
  const lang = "hans";
  const title = "HARTHELM 准备度自测";
  const desc = "高才通、优才与新加坡 Employment Pass 资料准备度自测。不评分、不报价、不承诺获批。";
  return shell(lang, "selfcheck/index.html", title, desc, selfcheckBody(), {
    extraHead: '<link rel="stylesheet" href="/selfcheck/styles.css">\n',
    extraScripts: '<script src="/selfcheck/app.js"></script>\n',
    robots: "noindex,nofollow",
    fixedPath: "/selfcheck/",
  });
}

function validateTree(html, file) {
  const banned = [
    /1[,，]\s*500/,
    /800\s*\+/,
    /3000\s*組家庭/,
    /3000\s*组家庭/,
    /極速獲批/,
    /极速获批/,
    /通過率超過/,
    /通过率超过/,
    /pass rate/i,
    /guaranteed approval/i,
    /NeoHarbor/i,
    /neoharbor/i,
    /新港灣/,
    /新港湾/,
    /身份獲批與診斷/,
    /身份获批与诊断/,
    /ESPECIALLY FOR HOME \(INTERNATIONAL\)/i,
    /100\s*%/,
    /href="#"/,
    /\/ops\//,
  ];
  for (const pattern of banned) {
    if (pattern.test(html)) throw new Error(file + " matched " + pattern);
  }
  if (!html.includes("office@harthelm.com")) throw new Error(file + " missing email");
  if (html.includes("pending-confirm") || html.includes("待 Kevin 确认") || html.includes("preview-ribbon") || html.includes("預覽改版") || html.includes("管家式全鏈路") || html.includes("管家式全链路") || html.includes("Steward-style delivery across the compliance chain")) {
    throw new Error(file + " still has a removed mark or line");
  }
  if (file.endsWith("legal/index.html") && (html.includes("draft-flag") || html.includes("草稿，需") || html.includes("Draft, for the owner"))) {
    throw new Error(file + " still has the draft banner");
  }
  if (!html.includes(PHONE_DISPLAY)) throw new Error(file + " missing phone");
  const videos = html.match(/<video\b[^>]*>/gi) || [];
  for (const tag of videos) {
    if (!/\bcontrols\b/.test(tag)) throw new Error(file + " video missing controls");
    if (/\bautoplay\b/i.test(tag)) throw new Error(file + " video autoplay");
  }
  const excluded = [
    /preview-admin/i,
    /preview-banner/i,
    /PREVIEW ·/,
    /helm-ttps/i,
    /helm-ep/i,
    /rednote\.com/i,
    /xiaohongshu\.com/i,
    /未上线/,
    /未上線/,
    /Not live/,
    /港签合规助手/,
    /港簽合規助手/,
    /天鼎/,
    /NENERGY/i,
    /华弘成/,
    /華弘成/,
  ];
  for (const pattern of excluded) {
    if (pattern.test(html)) throw new Error(file + " contains excluded material " + pattern);
  }
}

const pages = [
  ["index.html", home],
  ["about/index.html", about],
  ["services/index.html", services],
  ["tools/index.html", tools],
  ["process/index.html", process],
  ["insights/index.html", insights],
  ["cases.html", cases],
  ["asmtp/index.html", (lang) => redirectToServices(lang)],
  ["iang/index.html", (lang) => schemePage(lang, "iang/index.html", "iang.meta", "iang", IANG_PARAS)],
  ["legal/index.html", legal],
  ["legal/board-statement/index.html", boardStatement],
  ["b2b.html", b2bPage],
  ["case.html", scenesPage],
];

mkdirSync(join(OUT, "assets"), { recursive: true });
emitChromeJs(OUT);

const used = new Set();

for (const lang of LANGS) {
  for (const [route, build] of pages) {
    const html = build(lang.id);
    const rel = (lang.prefix ? lang.prefix.slice(1) + "/" : "") + (route === "index.html" ? "index.html" : route);
    const out = join(OUT, rel);
    mkdirSync(dirname(out), { recursive: true });
    // 跳轉頁（/asmtp/ 下線）不含頁腳，跳過頁腳必備項檢查
    if (route !== "asmtp/index.html") validateTree(html, rel);
    writeFileSync(out, html);
    used.add(rel);
  }
}

// The live self-check page is ahead of selfcheckBody() (direction step, offline pack v1.3).
// Writing that template would roll the public tool backwards, so only the shared header and footer are refreshed.
function patchSelfcheckChrome(outRoot) {
  const rel = "selfcheck/index.html";
  const file = join(outRoot, rel);
  if (!existsSync(file)) throw new Error("missing " + rel);
  let html = readFileSync(file, "utf8");
  const selfcheckOpts = { fixedPath: "/selfcheck/" };
  const titleMatch = html.match(/<title>([^<]*)<\/title>/);
  const descMatch = html.match(/<meta name="description" content="([^"]*)">/);
  if (!titleMatch || !descMatch) throw new Error("selfcheck title or description missing");
  const title = titleMatch[1]
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"');
  const description = descMatch[1]
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"');
  const seo = seoHeadBlock("hans", "selfcheck/index.html", title, description, selfcheckOpts);
  if (!/<title>[^<]*<\/title>/.test(html)) throw new Error("selfcheck title block not found");
  html = html.replace(/<link rel="canonical" href="[^"]+">\n?/g, "");
  html = html.replace(/<meta property="og:[^"]+" content="[^"]*">\n?/g, "");
  html = html.replace(/<link rel="alternate" hreflang="[^"]+" href="[^"]+">\n?/g, "");
  html = html.replace(/<meta name="twitter:[^"]+" content="[^"]*">\n?/g, "");
  html = html.replace(/<title>[^<]*<\/title>\s*/, (chunk) => chunk + seo);
  const headEnd = html.indexOf("</head>");
  if (headEnd > 0) {
    // 一次折叠 head 内的连续空行；正则要能吃 \r\n（Windows 检出是 CRLF，否则匹配不到会越跑越长）
    const nl = html.includes("\r\n") ? "\r\n" : "\n";
    html = html.slice(0, headEnd).replace(/\r?\n(?:[ \t]*\r?\n)+/g, nl) + html.slice(headEnd);
  }
  const beforeIcons = html.match(/<link rel="icon" href="\/assets\/favicon\.ico"/);
  if (!beforeIcons) throw new Error("selfcheck favicon not found");
  html = html.replace(
    /<link rel="icon" href="\/assets\/favicon\.ico"/,
    alternates("selfcheck/index.html", selfcheckOpts) + "\n" + '<link rel="icon" href="/assets/favicon.ico"',
  );
  const header = navHtml("hans", "selfcheck/index.html", selfcheckOpts);
  if (!/<header class="site-nav">[\s\S]*?<\/header>/.test(html)) throw new Error("selfcheck header not found");
  html = html.replace(/<header class="site-nav">[\s\S]*?<\/header>/, header);
  const tail = footer("hans");
  if (!/<footer class="site-footer">[\s\S]*?<script src="\/assets\/chrome\.js">/.test(html)) {
    throw new Error("selfcheck footer not found");
  }
  // 先清掉上一轮插入的转化条，再插一条，保证反复渲染不叠加（幂等）
  html = html.replace(/<div class="cta-band">[\s\S]*?<\/div><\/div>\r?\n?/g, "");
  html = html.replace(
    /<footer class="site-footer">[\s\S]*?<script src="\/assets\/chrome\.js">/,
    ctaBand("hans", "selfcheck/index.html") + "\n" + tail + "\n<script src=\"/assets/chrome.js\">",
  );
  if (!html.includes("id=\"step-direction\"") || !html.includes("HARTHELM-selfcheck-offline-v1.3.zip")) {
    throw new Error("selfcheck body was damaged");
  }
  if (/preview-admin|rednote\.com|helm-ttps|helm-ep|PREVIEW ·|\bautoplay\b/i.test(html)) {
    throw new Error("selfcheck chrome patch introduced excluded material");
  }
  writeFileSync(file, html);
  used.add(rel);
}
patchSelfcheckChrome(OUT);

/** Public HTML routes emitted by the generator (excludes noindex selfcheck). */
const SITEMAP_ROUTES = pages.map(([route]) => route).filter((route) => route !== "asmtp/index.html");
// /resources/ 为独立页（不由 pages 生成），单独入 sitemap
SITEMAP_ROUTES.push("resources/index.html");
// 行业包页已合并进 L2 行业页，不再入 sitemap（旧 URL 保留跳转）
// L2 行业页（三语）与 L3 流程页、小应用
const INDUSTRY_SLUGS = ["trade","corporate-services","accounting","legal","education","property","logistics","fnb-retail","contracting","content"];
SITEMAP_ROUTES.push(...INDUSTRY_SLUGS.map((s) => `resources/industry-${s}/index.html`));
SITEMAP_ROUTES.push("resources/chains/index.html", "resources/delivery/index.html");
SITEMAP_ROUTES.push("resources/scenarios/index.html", "resources/cases/index.html");
SITEMAP_ROUTES.push("resources/workflows/receipt-to-ledger/index.html");
SITEMAP_ROUTES.push("resources/workflows/inquiry-to-cash/index.html");
SITEMAP_ROUTES.push("resources/workflows/content-publishing/index.html");

function sitemapAlternateLinks(route) {
  return LANGS.map((item) => {
    const href = absoluteUrlFor(item.id, route);
    return `<xhtml:link rel="alternate" hreflang="${item.html}" href="${esc(href)}"/>`;
  }).join("\n    ");
}

const TODAY = new Date().toISOString().slice(0, 10);

/** 由站点 URL 反推仓库内文件路径（"/en/services/" -> "en/services/index.html"）。 */
function fileForUrl(urlPath) {
  if (urlPath === "/") return "index.html";
  if (urlPath.endsWith("/")) return urlPath.slice(1) + "index.html";
  return urlPath.slice(1);
}

/** lastmod 取该页最后一次提交日；工作区有未提交改动时用当天。绝不一律写「渲染当天」。 */
function lastmodFor(urlPath) {
  const rel = fileForUrl(urlPath);
  try {
    const dirty = execFileSync("git", ["status", "--porcelain", "--", rel], { encoding: "utf8" }).trim();
    if (dirty) return TODAY;
    const out = execFileSync("git", ["log", "-1", "--date=short", "--format=%ad", "--", rel], {
      encoding: "utf8",
    }).trim();
    return out || TODAY;
  } catch {
    return TODAY;
  }
}

function emitSitemapAndRobots(outRoot) {
  const urlBlocks = [];
  for (const route of SITEMAP_ROUTES) {
    for (const lang of LANGS) {
      const loc = absoluteUrlFor(lang.id, route);
      urlBlocks.push(`  <url>
    <loc>${esc(loc)}</loc>
    <lastmod>${lastmodFor(urlFor(lang.id, route))}</lastmod>
    ${sitemapAlternateLinks(route)}
  </url>`);
    }
  }
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlBlocks.join("\n")}
</urlset>
`;
  writeFileSync(join(outRoot, "sitemap.xml"), sitemap);
  const robots = `User-agent: *
Allow: /
Disallow: /c/
Disallow: /admin/
Disallow: /ops/
Disallow: /dashboard/
Disallow: /partners/recon/

Sitemap: ${SITE_ORIGIN}/sitemap.xml
`;
  writeFileSync(join(outRoot, "robots.txt"), robots);
}

emitSitemapAndRobots(OUT);

if (POLICIES.length !== 4) throw new Error("policy count");
if (SCHEMES.some((item) => /#tr$|#mt$|#eb1$/.test(item.href))) {
  throw new Error("services scheme list still includes a non-core scheme anchor (#tr/#mt/#eb1)");
}
const linkCount = POLICIES.reduce((sum, item) => sum + item.links.length, 0);
console.log("Wrote " + used.size + " pages, policies " + POLICIES.length + ", official links " + linkCount + ", schemes on services " + SCHEMES.length);
