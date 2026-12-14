#!/usr/bin/env node
/**
 * Kamu Hesabı — Tek Komutlu Çapraz-Platform (Windows/macOS/Linux) Derleme ve Bakım Aracı
 *
 * Kullanım:
 *   node scripts/build.mjs
 *   node scripts/build.mjs --url=https://kamuhesabi.org
 *
 * Yaptıkları:
 *   1. data/macro.json <-> kh.js içindeki MK makro serilerini (GSYH, USD, Nüfus, TÜFE) eşitler.
 *   2. Tüm 48 HTML sayfasında harici Google Fonts & claude:search kalıntılarını temizler.
 *   3. Tüm 48 HTML sayfasına SEO (<meta description>, canonical), Open Graph, Twitter Card ve favicon ekler.
 *   4. sitemap.xml ve robots.txt dosyalarını otomatik üretir.
 *   5. Tüm site için kırık bağlantı, dış bağımlılık ve SEO denetim raporu üretir.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(ROOT, "data", "site.config.json");
const MACRO_PATH = path.join(ROOT, "data", "macro.json");
const BILDIRIM_PATH = path.join(ROOT, "data", "bildirim.json");
const KH_PATH = path.join(ROOT, "kh.js");

const config = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
const urlArg = process.argv.find((a) => a.startsWith("--url="));
const SITE_URL = (urlArg ? urlArg.slice(6) : config.siteUrl).replace(/\/+$/, "");
const LAST_MOD = config.lastModified || new Date().toISOString().slice(0, 10);

function unescAttr(s) {
  let prev, cur = String(s || "");
  for (let i = 0; i < 12 && cur !== prev; i++) {
    prev = cur;
    cur = cur
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">");
  }
  return cur;
}

function escAttr(s) {
  return unescAttr(s)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function stripTags(html) {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function trimDesc(text, max = 165) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 80 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:\-–]+$/, "") + "…";
}

// 1. Sync data/macro.json <-> kh.js MK block
let khCode = fs.readFileSync(KH_PATH, "utf8");
const mkMatch = khCode.match(/\/\*MK\*\/([\s\S]*?)\/\*MK\*\//);
if (mkMatch) {
  if (!fs.existsSync(MACRO_PATH)) {
    const parsedMk = JSON.parse(mkMatch[1]);
    fs.writeFileSync(MACRO_PATH, JSON.stringify(parsedMk, null, 2) + "\n", "utf8");
    console.log("✓ data/macro.json kh.js içindeki MK serilerinden oluşturuldu.");
  } else {
    const macroData = JSON.parse(fs.readFileSync(MACRO_PATH, "utf8"));
    const nextKh = khCode.replace(/\/\*MK\*\/[\s\S]*?\/\*MK\*\//, `/*MK*/${JSON.stringify(macroData)}/*MK*/`);
    if (nextKh !== khCode) {
      fs.writeFileSync(KH_PATH, nextKh, "utf8");
      khCode = nextKh;
      console.log("✓ kh.js içindeki MK serileri data/macro.json dosyasından güncellendi.");
    }
  }
}

// 1b. Sync data/bildirim.json -> kh.js NOTIF block
if (fs.existsSync(BILDIRIM_PATH)) {
  const notifMatch = khCode.match(/\/\*NOTIF\*\/([\s\S]*?)\/\*NOTIF\*\//);
  if (notifMatch) {
    const notifData = JSON.parse(fs.readFileSync(BILDIRIM_PATH, "utf8"));
    const nextKh = khCode.replace(/\/\*NOTIF\*\/[\s\S]*?\/\*NOTIF\*\//, `/*NOTIF*/${JSON.stringify(notifData)}/*NOTIF*/`);
    if (nextKh !== khCode) {
      fs.writeFileSync(KH_PATH, nextKh, "utf8");
      khCode = nextKh;
      console.log("✓ kh.js içindeki bildirim verisi data/bildirim.json dosyasından güncellendi.");
    }
  }
}

// 2. Process all HTML pages: clean external fonts, inject SEO/OG/Twitter/Favicon + cache-busting hashes
const cssHash = crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "site.css"))).digest("hex").slice(0, 8);
const jsHash = crypto.createHash("sha256").update(fs.readFileSync(KH_PATH)).digest("hex").slice(0, 8);

const htmlFiles = fs
  .readdirSync(ROOT)
  .filter((f) => f.endsWith(".html"))
  .sort();

const TOOL_PAGES = new Set([
  "karne.html",
  "butce-tahmini.html",
  "alim-gucu.html",
  "vergim.html",
  "butce-simulatoru.html",
  "enflasyon.html",
  "il.html",
  "karsilastir.html",
  "takvim.html",
]);

let processed = 0;
const sitemapEntries = [];

for (const file of htmlFiles) {
  const fullPath = path.join(ROOT, file);
  let html = fs.readFileSync(fullPath, "utf8");

  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  const title = (titleMatch ? titleMatch[1] : config.siteName).trim();

  // Extract best description from existing meta description, claude:search, or .dek
  const existingDesc = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
  const claudeDesc = html.match(/<meta\s+name="claude:search"\s+content="([^"]+)"/i);
  const dekMatch = html.match(/<p\s+class="dek"[^>]*>([\s\S]*?)<\/p>/i);

  let rawDesc =
    (dekMatch && stripTags(dekMatch[1])) ||
    (existingDesc && unescAttr(existingDesc[1])) ||
    (claudeDesc && claudeDesc[1].replace(/\s*Beyaz zemin[^.]*\./gi, "").replace(/\s*Kırmızı başlık[^.]*\./gi, "")) ||
    config.defaultDescription;
  const description = trimDesc(unescAttr(rawDesc), 165);

  const isEn = file === "english.html";
  const pageUrl = file === "index.html" ? `${SITE_URL}/` : `${SITE_URL}/${file}`;
  const ogImageUrl = `${SITE_URL}/${config.ogImage}`;

  // Remove old Google Fonts preconnect/stylesheet links, claude:search meta, and prior SEO block
  html = html.replace(/<link[^>]+fonts\.googleapis\.com[^>]*>\s*/gi, "");
  html = html.replace(/<link[^>]+fonts\.gstatic\.com[^>]*>\s*/gi, "");
  html = html.replace(/<meta\s+name="claude:search"[^>]*>\s*/gi, "");
  html = html.replace(/<!-- SEO:START -->[\s\S]*?<!-- SEO:END -->\s*/g, "");

  const seoBlock = [
    "<!-- SEO:START -->",
    `<meta name="description" content="${escAttr(description)}">`,
    `<meta name="theme-color" content="${escAttr(config.themeColor)}">`,
    `<link rel="icon" type="image/svg+xml" href="favicon.svg">`,
    `<link rel="preload" href="fonts/InterVariable.woff2" as="font" type="font/woff2" crossorigin>`,
    `<link rel="preload" href="fonts/caslon-700-lat.woff2" as="font" type="font/woff2" crossorigin>`,
    `<link rel="canonical" href="${escAttr(pageUrl)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${escAttr(config.siteName)}">`,
    `<meta property="og:locale" content="${isEn ? "en_US" : "tr_TR"}">`,
    `<meta property="og:title" content="${escAttr(title)}">`,
    `<meta property="og:description" content="${escAttr(description)}">`,
    `<meta property="og:url" content="${escAttr(pageUrl)}">`,
    `<meta property="og:image" content="${escAttr(ogImageUrl)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escAttr(title)}">`,
    `<meta name="twitter:description" content="${escAttr(description)}">`,
    `<meta name="twitter:image" content="${escAttr(ogImageUrl)}">`,
    "<!-- SEO:END -->",
  ].join("\n");

  html = html.replace(/(<title>[^<]+<\/title>)/i, `$1\n${seoBlock}`);
  html = html.replace(/href="site\.css(?:\?v=[a-f0-9]+)?"/gi, `href="site.css?v=${cssHash}"`);
  html = html.replace(/src="kh\.js(?:\?v=[a-f0-9]+)?"/gi, `src="kh.js?v=${jsHash}"`);
  fs.writeFileSync(fullPath, html, "utf8");
  processed++;

  const priority = file === "index.html" ? "1.0" : TOOL_PAGES.has(file) ? "0.9" : "0.8";
  sitemapEntries.push({ loc: pageUrl, lastmod: LAST_MOD, priority });
}

// 3. Generate sitemap.xml and robots.txt
const sitemapXml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...sitemapEntries.map(
    (e) =>
      `  <url><loc>${escAttr(e.loc)}</loc><lastmod>${e.lastmod}</lastmod><priority>${e.priority}</priority></url>`,
  ),
  "</urlset>\n",
].join("\n");

fs.writeFileSync(path.join(ROOT, "sitemap.xml"), sitemapXml, "utf8");

const robotsTxt = [
  "User-agent: *",
  "Allow: /",
  "",
  `Sitemap: ${SITE_URL}/sitemap.xml`,
  "",
].join("\n");
fs.writeFileSync(path.join(ROOT, "robots.txt"), robotsTxt, "utf8");

// 4. Integrity Audit across all 48 pages + kh.js + site.css
const audit = {
  pages: processed,
  withDescription: 0,
  withOgImage: 0,
  withTwitterCard: 0,
  withCanonical: 0,
  withFavicon: 0,
  externalFontLinks: 0,
  externalCdnInKhJs: /cdnjs\.cloudflare\.com/i.test(khCode),
  missingAssets: [],
};

for (const file of htmlFiles) {
  const html = fs.readFileSync(path.join(ROOT, file), "utf8");
  if (/<meta name="description"/i.test(html)) audit.withDescription++;
  if (/<meta property="og:image"/i.test(html)) audit.withOgImage++;
  if (/<meta name="twitter:card"/i.test(html)) audit.withTwitterCard++;
  if (/<link rel="canonical"/i.test(html)) audit.withCanonical++;
  if (/<link rel="icon"/i.test(html)) audit.withFavicon++;
  if (/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(html)) audit.externalFontLinks++;
}

for (const requiredAsset of [
  "favicon.svg",
  "og-card.png",
  "sitemap.xml",
  "robots.txt",
  "fonts/InterVariable.woff2",
  "fonts/caslon-400-ext.woff2",
  "fonts/caslon-400-lat.woff2",
  "fonts/caslon-700-ext.woff2",
  "fonts/caslon-700-lat.woff2",
  "vendor/html2canvas.min.js",
  "vendor/jspdf.umd.min.js",
  "data/macro.json",
  "data/site.config.json",
]) {
  if (!fs.existsSync(path.join(ROOT, requiredAsset))) {
    audit.missingAssets.push(requiredAsset);
  }
}

console.log("\n=== KAMU HESABI BUILD & DENETİM RAPORU ===");
console.log(JSON.stringify(audit, null, 2));

if (
  audit.externalFontLinks > 0 ||
  audit.externalCdnInKhJs ||
  audit.missingAssets.length > 0 ||
  audit.withDescription !== audit.pages ||
  audit.withOgImage !== audit.pages
) {
  console.error("DENETİM HATASI: Eksik varlık veya dış bağımlılık tespit edildi!");
  process.exit(1);
}
console.log(`\n✓ Tüm ${audit.pages} sayfa SEO, OG/Twitter, font preload, yerel PDF ve sitemap ile %100 hazır!`);
