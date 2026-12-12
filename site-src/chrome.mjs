import { writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  ADDRESS,
  PHONE_DISPLAY,
  PHONE_WA,
  RENEWAL_DIAGNOSIS_LABEL,
  SITE_ORIGIN,
  STR,
} from "./content.mjs";

export const LANGS = [
  { id: "hant", html: "zh-Hant", prefix: "" },
  { id: "hans", html: "zh-Hans", prefix: "/zh-hans" },
  { id: "en", html: "en", prefix: "/en" },
];

export const NAV = [
  ["index.html", "nav.home"],
  ["about/index.html", "nav.about"],
  ["services/index.html", "nav.services"],
  ["tools/index.html", "nav.tools"],
  ["resources/index.html", "nav.resources"],
  ["process/index.html", "nav.process"],
  ["insights/index.html", "nav.insights"],
  ["cases.html", "nav.cases"],
  ["legal/index.html", "nav.legal"],
];

export const FOOT_EXTRAS = [
  ["case.html", "foot.scenes"],
  ["b2b.html", "b2b.cta"],
  ["selfcheck/index.html", "dx.free.cta"],
];

export const EMAIL = "office@harthelm.com";

export function esc(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function t(lang, key) {
  const row = STR[key];
  if (!row || !row[lang]) throw new Error("Missing key " + key + " / " + lang);
  return row[lang];
}

export function tx(lang, obj) {
  if (!obj || !obj[lang]) throw new Error("Missing inline " + lang + " " + JSON.stringify(obj));
  return obj[lang];
}

export function urlFor(langId, route) {
  if (route === "selfcheck/index.html" || route === "/selfcheck/") return "/selfcheck/";
  const lang = LANGS.find((item) => item.id === langId);
  if (!lang) throw new Error("Unknown lang " + langId);
  if (route === "index.html") return (lang.prefix || "") + "/" || "/";
  if (route.endsWith("/index.html")) {
    return lang.prefix + "/" + route.slice(0, -"index.html".length);
  }
  return lang.prefix + "/" + route;
}

export function absoluteUrlFor(langId, route, opts) {
  if (opts && opts.fixedPath) return SITE_ORIGIN + opts.fixedPath;
  const path = urlFor(langId, route);
  if (path === "/") return SITE_ORIGIN + "/";
  return SITE_ORIGIN + path;
}

const OG_LOCALE = { hant: "zh_TW", hans: "zh_CN", en: "en_US" };

/* 结构化数据：站点级 Organization + WebSite；服务页另加 Service/OfferCatalog。
   文字一律取自 content.mjs 既有条目，不新增任何事实。 */
function serviceNames(lang) {
  return [
    RENEWAL_DIAGNOSIS_LABEL[lang],
    t(lang, "life.s2"),
    t(lang, "life.s3"),
    t(lang, "life.s4"),
  ];
}

function orgNode(lang) {
  return {
    "@type": "ProfessionalService",
    "@id": SITE_ORIGIN + "/#organization",
    name: lang === "en" ? "HARTHELM" : "HARTHELM｜家舵",
    alternateName: "HARTHELM",
    url: absoluteUrlFor(lang, "index.html"),
    logo: SITE_ORIGIN + "/assets/logo-horizontal-reversed.png",
    image: SITE_ORIGIN + "/assets/og-share-1200x630.png",
    telephone: PHONE_DISPLAY,
    email: EMAIL,
    address: {
      "@type": "PostalAddress",
      streetAddress: ADDRESS[lang] || ADDRESS.hant,
      addressCountry: "HK",
    },
    areaServed: [
      { "@type": "Country", name: "Hong Kong" },
      { "@type": "Country", name: "Singapore" },
    ],
    knowsLanguage: ["zh-Hant", "zh-Hans", "en"],
    description: t(lang, "meta.home.desc"),
  };
}

export function jsonLdBlock(lang, route, canonical) {
  const meta = LANGS.find((item) => item.id === lang);
  const graph = [
    orgNode(lang),
    {
      "@type": "WebSite",
      "@id": SITE_ORIGIN + "/#website",
      url: absoluteUrlFor(lang, "index.html"),
      name: lang === "en" ? "HARTHELM" : "HARTHELM｜家舵",
      inLanguage: meta.html,
      publisher: { "@id": SITE_ORIGIN + "/#organization" },
    },
  ];
  if (route === "services/index.html") {
    graph.push({
      "@type": "Service",
      "@id": canonical + "#service",
      serviceType: t(lang, "nav.services"),
      provider: { "@id": SITE_ORIGIN + "/#organization" },
      areaServed: [
        { "@type": "Country", name: "Hong Kong" },
        { "@type": "Country", name: "Singapore" },
      ],
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: t(lang, "nav.services"),
        itemListElement: serviceNames(lang).map((name) => ({
          "@type": "Offer",
          itemOffered: { "@type": "Service", name },
        })),
      },
    });
  }
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replaceAll("</", "<\\/");
  return `<script type="application/ld+json">${json}</script>`;
}

export function seoHeadBlock(lang, route, title, description, opts) {
  const canonical = absoluteUrlFor(lang, route, opts);
  const locale = OG_LOCALE[lang] || OG_LOCALE.hant;
  return `<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="HARTHELM">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${SITE_ORIGIN}/assets/og-share-1200x630.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="HARTHELM｜家舵 — 為家掌舵 · 為業遠行">
<meta property="og:locale" content="${locale}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE_ORIGIN}/assets/og-share-1200x630.png">
`;
}

function langSwitchHref(item, route, opts) {
  if (opts && opts.fixedPath) return opts.fixedPath;
  return urlFor(item.id, route);
}

export function navHtml(lang, route, opts) {
  const links = NAV.map(([itemRoute, key]) => {
    const current = itemRoute === route ? ' aria-current="page"' : "";
    return `<a href="${esc(urlFor(lang, itemRoute))}"${current}>${esc(t(lang, key))}</a>`;
  }).join("");
  const langs = LANGS.map((item) => {
    const current = item.id === lang ? ' aria-current="true"' : "";
    const label = item.id === "hant" ? "繁" : item.id === "hans" ? "简" : "EN";
    return `<a href="${esc(langSwitchHref(item, route, opts))}" hreflang="${item.html}" lang="${item.html}"${current}>${label}</a>`;
  }).join("");
  return `<header class="site-nav">
    <div class="nav-inner">
      <a class="brand" href="${esc(urlFor(lang, "index.html"))}"><img src="/assets/logo-horizontal-reversed.svg" alt="HARTHELM" width="176" height="52"></a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-panel" aria-label="${esc(t(lang, "nav.menu"))}"><span></span><span></span><span></span></button>
      <div id="nav-panel" class="nav-panel">
        <nav class="nav-links" aria-label="${esc(t(lang, "nav.primary"))}">${links}</nav>
        <div class="lang-switch" aria-label="${esc(t(lang, "lang.group"))}">${langs}</div>
      </div>
    </div>
  </header>`;
}

export function alternates(route, opts) {
  const links = LANGS.map((item) => {
    const href = absoluteUrlFor(item.id, route, opts);
    return `<link rel="alternate" hreflang="${item.html}" href="${esc(href)}">`;
  });
  const xDefault = absoluteUrlFor("hant", route, opts);
  links.push(`<link rel="alternate" hreflang="x-default" href="${esc(xDefault)}">`);
  return links.join("\n");
}

function legalDisclaimer(lang) {
  return tx(lang, {
    hant: "以上為服務範圍介紹，不構成獲批承諾；個案以香港入境事務處、新加坡人力部（MOM）及相關部門要求為準。審批由有關當局酌情決定，個別結果不同。累計接觸與服務個案 1000 餘個（不以獲批計）。個人資料依香港《個人資料（私隱）條例》（第 486 章）處理。如涉及新加坡的個人資料，亦按新加坡《個人資料保護法》（Personal Data Protection Act 2012）處理。",
    hans: "以上为服务范围介绍，不构成获批承诺；个案以香港入境事务处、新加坡人力部（MOM）及相关部门要求为准。审批由有关当局酌情决定，个别结果不同。累计接触与服务个案 1000 余个（不以获批计）。个人资料依香港《个人资料（私隐）条例》（第 486 章）处理。如涉及新加坡的个人资料，亦按新加坡《个人资料保护法》（Personal Data Protection Act 2012）处理。",
    en: "The pages describe a scope of work. They are not a promise of approval. Each case follows the requirements of Hong Kong Immigration, Singapore MOM, and any other authority involved. Those authorities decide, and individual outcomes differ. More than 1,000 cases we have come into contact with or served (not counted by approvals). Personal data we receive is handled under the Personal Data (Privacy) Ordinance (Cap. 486). Where personal data relates to Singapore, it is also handled under Singapore’s Personal Data Protection Act 2012.",
  });
}

export function footer(lang, opts) {
  const legalPage = !!(opts && opts.legal);
  const entityLines = lang === "en"
    ? `<p>${esc(t(lang, "foot.entityEn"))}</p>`
    : `<p>${esc(t(lang, "foot.entityLabel"))}：${esc(t(lang, "foot.entityName"))}</p>
          <p>${esc(t(lang, "foot.entityEn"))}</p>`;
  const address = esc(ADDRESS[lang]);
  const disclaimer = legalPage ? esc(legalDisclaimer(lang)) : esc(t(lang, "foot.disclaimer"));
  const pages = NAV.map(([route, key]) => {
    return `<li><a href="${esc(urlFor(lang, route))}">${esc(t(lang, key))}</a></li>`;
  }).join("");
  const extras = FOOT_EXTRAS.map(([route, key]) => {
    return `<li><a href="${esc(urlFor(lang, route))}">${esc(t(lang, key))}</a></li>`;
  }).join("");
  return `<footer class="site-footer">
    <div class="wrap">
      <div class="compliance"><p>${disclaimer}</p></div>
      <div class="foot-grid">
        <div>
          <h2>HARTHELM</h2>
          <p>${esc(t(lang, "foot.tagline"))}</p>
          ${entityLines}
        </div>
        <div>
          <h3>${esc(t(lang, "foot.contact"))}</h3>
          <p>Tel / WhatsApp <a href="https://wa.me/${PHONE_WA}">${esc(PHONE_DISPLAY)}</a></p>
          <p>Email <a href="mailto:${EMAIL}">${EMAIL}</a></p>
          <p>${address}</p>
        </div>
        <div>
          <h3>${esc(t(lang, "foot.quick"))}</h3>
          <ul>
            ${pages}
            ${extras}
          </ul>
        </div>
      </div>
      <p class="subfoot">${esc(t(lang, "foot.copy"))}</p>
    </div>
  </footer>
  <a class="wa-float" style="background:#0F7A43;color:#fff" href="https://wa.me/${PHONE_WA}" target="_blank" rel="noopener">
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
    <span>${esc(t(lang, "wa.name"))}</span>
    <span class="wa-num">${esc(PHONE_DISPLAY)}</span>
  </a>`;
}

/** 获客转化入口（A 类：零收集）。只把已有的电话与邮箱变成可点击入口，不收集任何个人资料。 */
const PAGE_LABEL = {
  "index.html": "P0",
  "services/index.html": "P1",
  "tools/index.html": "P2",
  "process/index.html": "P3",
  "insights/index.html": "P4",
  "cases.html": "P5",
  "case.html": "P5",
  "about/index.html": "P6",
  "b2b.html": "P7",
  "iang/index.html": "P8",
  "asmtp/index.html": "P8",
  "selfcheck/index.html": "P9",
};

export function ctaBand(lang, route) {
  const code = PAGE_LABEL[route] || "P0";
  const ask = tx(lang, {
    hant: "想知道你這種情況要怎麼走？",
    hans: "想知道你这种情况要怎么走？",
    en: "Not sure how a case like yours would be handled?",
  });
  const waLabel = tx(lang, {
    hant: "WhatsApp 直接問",
    hans: "WhatsApp 直接问",
    en: "Ask on WhatsApp",
  });
  const mailLabel = tx(lang, {
    hant: "電郵查詢",
    hans: "电邮查询",
    en: "Email us",
  });
  const pre = tx(lang, {
    hant: `我在看官網（${code}），想了解：`,
    hans: `我在看官网（${code}），想了解：`,
    en: `I am reading your site (${code}) and would like to ask:`,
  });
  const wa = `https://wa.me/${PHONE_WA}?text=${encodeURIComponent(pre)}`;
  const mail = `mailto:${EMAIL}?subject=${encodeURIComponent(code + " - " + (lang === "en" ? "Enquiry" : "官網查詢"))}`;
  return `<div class="cta-band"><div class="wrap">
    <p class="cta-ask">${esc(ask)}</p>
    <div class="cta-btns">
      <a class="btn btn-gold" href="${esc(wa)}" target="_blank" rel="noopener">${esc(waLabel)}</a>
      <a class="btn btn-line" href="${esc(mail)}">${esc(mailLabel)} · ${esc(EMAIL)}</a>
    </div>
  </div></div>`;
}

export function shell(lang, route, title, description, body, opts) {
  const meta = LANGS.find((item) => item.id === lang);
  const extraHead = (opts && opts.extraHead) || "";
  const extraScripts = (opts && opts.extraScripts) || "";
  const bodyClass = opts && opts.bodyClass ? ` class="${opts.bodyClass}"` : "";
  const robots = opts && opts.robots ? `<meta name="robots" content="${esc(opts.robots)}">\n` : "";
  return `<!DOCTYPE html>
<html lang="${meta.html}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${seoHeadBlock(lang, route, title, description, opts)}<meta name="description" content="${esc(description)}">
${jsonLdBlock(lang, route, absoluteUrlFor(lang, route, opts))}
${robots}<link rel="icon" href="/assets/favicon.ico" sizes="any">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
${alternates(route, opts)}
<link rel="preload" href="/assets/fonts/NotoSansTC-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css">
${extraHead}</head>
<body${bodyClass}>
<div class="site-top">
${navHtml(lang, route, opts)}
</div>
${body}
${ctaBand(lang, route, opts)}
${footer(lang, opts)}
<script src="/assets/chrome.js"></script>
<script src="/assets/site.js"></script>
${extraScripts}</body>
</html>
`;
}

export function chromeData() {
  const nav = NAV.map(([route, key]) => ({
    route,
    href: Object.fromEntries(LANGS.map((lang) => [lang.id, urlFor(lang.id, route)])),
    label: STR[key],
  }));
  const extras = FOOT_EXTRAS.map(([route, key]) => ({
    route,
    href: Object.fromEntries(LANGS.map((lang) => [lang.id, urlFor(lang.id, route)])),
    label: STR[key],
  }));
  const footerStrings = {};
  for (const lang of LANGS) {
    const id = lang.id;
    footerStrings[id] = {
      tagline: t(id, "foot.tagline"),
      entityLabel: t(id, "foot.entityLabel"),
      entityName: t(id, "foot.entityName"),
      entityEn: t(id, "foot.entityEn"),
      contact: t(id, "foot.contact"),
      quick: t(id, "foot.quick"),
      copy: t(id, "foot.copy"),
      disclaimer: t(id, "foot.disclaimer"),
      legalDisclaimer: legalDisclaimer(id),
      wa: t(id, "wa.name"),
      address: ADDRESS[id],
      menu: t(id, "nav.menu"),
      primary: t(id, "nav.primary"),
      langGroup: t(id, "lang.group"),
    };
  }
  return {
    brand: "HARTHELM",
    email: EMAIL,
    phoneDisplay: PHONE_DISPLAY,
    phoneWa: PHONE_WA,
    logo: "/assets/logo-horizontal-reversed.svg",
    langs: LANGS,
    nav,
    extras,
    footer: footerStrings,
  };
}

export function emitChromeJs(root) {
  const data = chromeData();
  const js = `/* Generated from site-src/chrome.mjs. Do not edit by hand. Header and footer are also stamped into HTML at build time. */
(function (global) {
  var CHROME = ${JSON.stringify(data, null, 2)};
  function fillPlaceholders() {
    if (typeof document === "undefined") return;
    var slots = document.querySelectorAll("[data-harthelm-chrome]");
    if (!slots.length) return;
    /* Pages already have stamped chrome. Placeholders are a fallback only. */
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fillPlaceholders);
    } else {
      fillPlaceholders();
    }
  }
  global.HARTHELM_CHROME = CHROME;
})(typeof window !== "undefined" ? window : globalThis);
`;
  writeFileSync(join(root, "assets/chrome.js"), js);
}
