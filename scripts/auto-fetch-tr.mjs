#!/usr/bin/env node
/**
 * Kamu Hesabı — 2 Saatlik Otomatik Resmî Veri Kontrol Betiği
 * Sıfır dış bağımlılık (Node 20 yerleşik fetch + AbortSignal.timeout).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_PATH = path.join(ROOT, "data", "canli-durum.json");

const UA = "Mozilla/5.0 (compatible; KamuHesabiBot/1.0; +https://mfgyatirim.github.io/kamu-hesabi/)";

async function fetchText(url) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(15000),
    headers: { "User-Agent": UA, "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.5" },
  });
  const text = await res.text();
  return { status: res.status, ok: res.ok, text };
}

async function fetchJson(url) {
  const { status, ok, text } = await fetchText(url);
  if (!ok) return { status, ok, data: null };
  try {
    return { status, ok, data: JSON.parse(text) };
  } catch (err) {
    return { status, ok: false, error: "JSON parse hatası: " + (err?.message || err), data: null };
  }
}

function stripTags(s) {
  return String(s || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function extractLinks(html, baseUrl, reFilter, limit = 20, category = null) {
  const out = [];
  const seen = new Set();
  const re = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    let href = m[1].trim();
    const text = stripTags(m[2]);
    if (!href || href.startsWith("#") || href.startsWith("javascript:")) continue;
    try {
      href = new URL(href, baseUrl).href;
    } catch {}
    if (reFilter && !reFilter.test(text + " " + href)) continue;
    const key = (category || "") + "|" + href + "|" + text;
    if (seen.has(key)) continue;
    seen.add(key);
    const item = { text: text.slice(0, 180), href };
    if (category) item.category = category;
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

async function fetchTcmbFx() {
  const url = "https://www.tcmb.gov.tr/kurlar/today.xml";
  try {
    const { status, ok, text } = await fetchText(url);
    if (!ok) return { ok: false, status, url };
    const dateMatch = text.match(/<Tarih_Date[^>]*\bTarih="([^"]+)"/i) || text.match(/\bDate="([^"]+)"/i);
    const parseCur = (code) => {
      const m = text.match(new RegExp(`<Currency[^>]*CurrencyCode="${code}"[^>]*>([\\s\\S]*?)<\/Currency>`, "i"));
      if (!m) return null;
      const buy = m[1].match(/<ForexBuying>([^<]*)<\/ForexBuying>/i)?.[1]?.trim() || null;
      const sell = m[1].match(/<ForexSelling>([^<]*)<\/ForexSelling>/i)?.[1]?.trim() || null;
      return {
        buying: buy ? Number(buy) : null,
        selling: sell ? Number(sell) : null,
      };
    };
    return {
      ok: true,
      status,
      url,
      tarih: dateMatch ? dateMatch[1] : null,
      USD: parseCur("USD"),
      EUR: parseCur("EUR"),
    };
  } catch (err) {
    return { ok: false, url, error: err?.message || String(err) };
  }
}

function parseMuhasebatTreeIds(renderedHtml) {
  const fallback = { year: "2026", denge: "4026", gelir: "4027", gider: "4028" };
  if (!renderedHtml) return fallback;

  const years = [];
  const yRe = /data-name="(20\d{2})\s+Merkezi Yönetim Konsolide Bütçe İstatistikleri"[^>]*data-id="(\d+)"/gi;
  let ym;
  while ((ym = yRe.exec(renderedHtml)) !== null) {
    years.push({ year: Number(ym[1]), id: ym[2], idx: ym.index });
  }
  if (years.length === 0) return fallback;

  years.sort((a, b) => b.year - a.year);
  const chosen = years[0];
  const nextYear = years.find((y) => y.idx > chosen.idx);
  const slice = renderedHtml.slice(chosen.idx, nextYear ? nextYear.idx : chosen.idx + 3000);

  const findId = (namePattern, fb) => {
    const m = slice.match(new RegExp(`data-name="([^"]*${namePattern}[^"]*)"[^>]*data-id="(\\d+)"`, "i"));
    return m ? m[2] : fb;
  };

  return {
    year: String(chosen.year),
    denge: findId("Bütçe Dengesi", fallback.denge),
    gelir: findId("Bütçe Gelir", fallback.gelir),
    gider: findId("Bütçe Gider", fallback.gider),
  };
}

async function fetchMuhasebatButce() {
  const pageUrl = "https://muhasebat.hmb.gov.tr/merkezi-yonetim-butce-istatistikleri";
  const apiUrl = "https://muhasebat.hmb.gov.tr/portal/v2/pages?slug=merkezi-yonetim-butce-istatistikleri";
  try {
    const { status, ok, data } = await fetchJson(apiUrl);
    if (!ok || !Array.isArray(data) || !data[0]?.content?.rendered) {
      return { ok: false, status, url: pageUrl, api_url: apiUrl, links: [] };
    }

    const ids = parseMuhasebatTreeIds(data[0].content.rendered);
    const endpoints = [
      { category: "denge", name: "Bütçe Dengesi", id: ids.denge },
      { category: "gelir", name: "Bütçe Gelir Tabloları", id: ids.gelir },
      { category: "gider", name: "Bütçe Gider Tabloları", id: ids.gider },
    ];

    const filesResults = await Promise.all(
      endpoints.map(async (ep) => {
        const u = `https://muhasebat.hmb.gov.tr/portal/v2/files?name=${encodeURIComponent(ep.name)}&id=${ep.id}`;
        const res = await fetchJson(u);
        const contentHtml = res?.data?.content || "";
        return extractLinks(contentHtml, "https://muhasebat.hmb.gov.tr", /\.xlsx?/i, 15, ep.category);
      })
    );

    const links = filesResults.flat();
    const dengeLinks = links.filter((l) => l.category === "denge");
    const preferredDenge =
      dengeLinks.find(
        (l) => /Merkezi-Yonetim-Konsolide-Butce-Denge-Tablosu/i.test(l.href) && !/Onceki-Yilla|Karsilastirmali/i.test(l.href)
      ) ||
      dengeLinks.find((l) => /Denge/i.test(l.text + " " + l.href)) ||
      dengeLinks[0] ||
      null;

    return {
      ok: links.length > 0,
      status,
      url: pageUrl,
      api_url: apiUrl,
      year: ids.year,
      ids: { denge: ids.denge, gelir: ids.gelir, gider: ids.gider },
      denge_xls_url: preferredDenge ? preferredDenge.href : null,
      links,
    };
  } catch (err) {
    return { ok: false, url: pageUrl, api_url: apiUrl, error: err?.message || String(err), links: [] };
  }
}

async function fetchHmbKamuFinansmani() {
  const url = "https://www.hmb.gov.tr/kamu-finansmani-istatistikleri";
  try {
    const { status, ok, text } = await fetchText(url);
    if (!ok) return { ok: false, status, url, links: [] };
    let links = extractLinks(text, url, /202[67]|nakit|borç|borc|finansman|\.xlsx?|\.pdf/i, 12);
    if (links.length === 0) {
      const api = await fetchJson("https://www.hmb.gov.tr/portal/v2/pages?slug=kamu-finansmani-istatistikleri");
      const rendered = Array.isArray(api?.data) ? api.data[0]?.content?.rendered || "" : "";
      if (rendered) {
        links = extractLinks(rendered, url, /202[67]|nakit|borç|borc|finansman|\.xlsx?|\.pdf/i, 12);
      }
    }
    return { ok: true, status, url, links };
  } catch (err) {
    return { ok: false, url, error: err?.message || String(err), links: [] };
  }
}

async function fetchSourceLinks(url, reFilter, limit = 12) {
  try {
    const { status, ok, text } = await fetchText(url);
    if (!ok) return { ok: false, status, url, links: [] };
    const links = extractLinks(text, url, reFilter, limit);
    return { ok: true, status, url, links };
  } catch (err) {
    return { ok: false, url, error: err?.message || String(err), links: [] };
  }
}

async function main() {
  let existing = null;
  if (fs.existsSync(OUT_PATH)) {
    try {
      existing = JSON.parse(fs.readFileSync(OUT_PATH, "utf8"));
    } catch {}
  }

  const [fx, muhasebat, hmbKamu, tuikEnflasyon] = await Promise.all([
    fetchTcmbFx(),
    fetchMuhasebatButce(),
    fetchHmbKamuFinansmani(),
    fetchSourceLinks(
      "https://data.tuik.gov.tr/Kategori/GetKategori?p=Enflasyon-ve-Fiyat-106",
      /Tüketici Fiyat|Enflasyon|202[67]|Bulten|HaberBultenleri/i,
      10
    ),
  ]);

  const keepValid = (next, prev) => (!next?.ok && prev?.ok ? prev : next);

  const newPayload = {
    fx: keepValid(fx, existing?.fx),
    sources: {
      muhasebat_butce: keepValid(muhasebat, existing?.sources?.muhasebat_butce),
      hmb_kamu_finansmani: keepValid(hmbKamu, existing?.sources?.hmb_kamu_finansmani),
      tuik_enflasyon: keepValid(tuikEnflasyon, existing?.sources?.tuik_enflasyon),
    },
  };

  const oldPayload = existing
    ? { fx: existing.fx, sources: existing.sources }
    : null;

  const changed = !oldPayload || JSON.stringify(newPayload) !== JSON.stringify(oldPayload);

  if (changed) {
    fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
    const out = {
      checked_at: new Date().toISOString(),
      ...newPayload,
    };
    fs.writeFileSync(OUT_PATH, JSON.stringify(out, null, 2) + "\n", "utf8");
    console.log("data/canli-durum.json guncellendi. denge_xls_url =", out.sources.muhasebat_butce?.denge_xls_url);
  } else {
    console.log("Veri degisikligi yok; data/canli-durum.json degistirilmedi.");
  }
}

main().catch((err) => {
  console.error("auto-fetch-tr uyari:", err?.message || err);
  process.exit(0);
});
