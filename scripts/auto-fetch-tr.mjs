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

function stripTags(s) {
  return String(s || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function extractLinks(html, baseUrl, reFilter, limit = 12) {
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
    if (!reFilter.test(text + " " + href)) continue;
    const key = href + "|" + text;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ text: text.slice(0, 180), href });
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
    fetchSourceLinks(
      "https://muhasebat.hmb.gov.tr/merkezi-yonetim-butce-istatistikleri",
      /202[67]|bütçe|butce|\.xlsx?|\.pdf/i,
      12
    ),
    fetchSourceLinks(
      "https://www.hmb.gov.tr/kamu-finansmani-istatistikleri",
      /202[67]|nakit|borç|borc|finansman|\.xlsx?|\.pdf/i,
      12
    ),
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
    console.log("data/canli-durum.json guncellendi.");
  } else {
    console.log("Veri degisikligi yok; data/canli-durum.json degistirilmedi.");
  }
}

main().catch((err) => {
  console.error("auto-fetch-tr uyari:", err?.message || err);
  process.exit(0);
});
