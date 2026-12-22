#!/usr/bin/env node
/**
 * Kamu Hesabı — 2 Saatlik Otomatik Resmî Veri Kontrol & Link Keşif Betiği
 * Sıfır dış bağımlılık (Node 20+ yerleşik fetch + AbortSignal.timeout).
 *
 * Keşfettiği birincil resmî kaynaklar:
 *   1. TCMB Günlük Gösterge Kurları (today.xml: USD, EUR)
 *   2. TCMB / TÜİK Aylık Tüketici Fiyatları (TÜFE yıllık & aylık %)
 *   3. HMB Muhasebat TÜM 4 Bütçe Ağacı (son yıl + önceki yıl):
 *      - Merkezi Yönetim Konsolide (Denge, Gelir Detay2, Gider Ekod4 / Fkod3 / Program / Eko_Fonk)
 *      - Genel Bütçe (Kuruluş Bazında + Gelir Ekod4)
 *      - Özel Bütçe (Kuruluş Bazında — 128 devlet üniversitesi + KGM, DSİ vb.)
 *      - Düzenleyici ve Denetleyici Kurumlar (Kuruluş Bazında)
 *   4. HMB Kamu Finansmanı İstatistikleri (Borç Stoku Döviz-Faiz, Ortalama Vade, Enstrüman)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_PATH = path.join(ROOT, "data", "canli-durum.json");

const UA = "Mozilla/5.0 (compatible; KamuHesabiBot/2.0; +https://mfgyatirim.github.io/kamu-hesabi/)";

async function fetchText(url, timeoutMs = 18000) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { "User-Agent": UA, "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.5" },
  });
  const text = await res.text();
  return { status: res.status, ok: res.ok, text };
}

async function fetchJson(url, timeoutMs = 18000) {
  const { status, ok, text } = await fetchText(url, timeoutMs);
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

function extractLinks(html, baseUrl, reFilter, limit = 25, category = null) {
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
    const key = (category || "") + "|" + href;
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

async function fetchTcmbCpi() {
  const url = "https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Istatistikler/Enflasyon+Verileri/Tuketici+Fiyatlari";
  try {
    const { status, ok, text } = await fetchText(url);
    if (!ok) return { ok: false, status, url };
    const plain = stripTags(text.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " "));
    const matches = [...plain.matchAll(/\b(\d{2})-(20\d{2})\s+(-?\d{1,3}[.,]\d{1,2})\s+(-?\d{1,2}[.,]\d{1,2})/g)];
    if (!matches.length) return { ok: false, status, url, error: "TÜFE tablosu ayrıştırılamadı" };
    const rows = matches.slice(0, 24).map((m) => ({
      period: `${m[2]}-${m[1]}`,
      yoy: Number(m[3].replace(",", ".")),
      mom: Number(m[4].replace(",", ".")),
    }));
    const latest = rows[0];
    return { ok: true, status, url, latest, recent: rows.slice(0, 14) };
  } catch (err) {
    return { ok: false, url, error: err?.message || String(err) };
  }
}

/**
 * Muhasebat merkezi-yonetim-butce-istatistikleri sayfasındaki 4 ağacı
 * (Merkezi Yönetim, Genel Bütçe, Özel Bütçe, DDK) son yıl + önceki yıl için ayrıştırır.
 */
function parseAllMuhasebatTrees(renderedHtml) {
  const nodes = [];
  const re = /data-name="([^"]+)"[^>]*data-id="(\d+)"/gi;
  let m;
  while ((m = re.exec(renderedHtml || "")) !== null) {
    nodes.push({ name: m[1].trim(), id: m[2] });
  }

  function findYearFolders(yearRegex) {
    const found = [];
    for (let i = 0; i < nodes.length; i++) {
      const ym = nodes[i].name.match(yearRegex);
      if (!ym) continue;
      const year = Number(ym[1]);
      // Next 1-4 children before next year header
      const sub = { year, rootId: nodes[i].id, denge: null, gelir: null, gider: null };
      for (let j = i + 1; j < Math.min(i + 6, nodes.length); j++) {
        if (/^20\d{2}\s/.test(nodes[j].name) || /İstatistikleri$/i.test(nodes[j].name)) break;
        const nm = nodes[j].name.toLocaleLowerCase("tr-TR");
        if (nm.includes("dengesi") && !sub.denge) sub.denge = nodes[j].id;
        else if (nm.includes("gelir") && !sub.gelir) sub.gelir = nodes[j].id;
        else if (nm.includes("gider") && !sub.gider) sub.gider = nodes[j].id;
      }
      found.push(sub);
    }
    found.sort((a, b) => b.year - a.year);
    return found;
  }

  const myList = findYearFolders(/^(20\d{2})\s+Merkezi Yönetim Konsolide Bütçe/i);
  const gbList = findYearFolders(/^(20\d{2})\s+Yılı Genel Bütçe İstatistikleri/i);
  const obList = findYearFolders(/^(20\d{2})\s+Yılı Özel Bütçe İstatistikleri/i);
  const ddkList = findYearFolders(/^(20\d{2})\s+Yılı Düzenleyici ve Denetleyici Kurumlar/i);

  const curYear = myList[0]?.year || 2026;
  const prevYear = curYear - 1;
  const pick = (list, y) => list.find((x) => x.year === y) || null;

  return {
    year: String(curYear),
    prev_year: String(prevYear),
    cur: {
      my: pick(myList, curYear) || { denge: "4026", gelir: "4027", gider: "4028" },
      gb: pick(gbList, curYear) || { gider: "4030", gelir: "4031", denge: "4032" },
      ob: pick(obList, curYear) || { gider: "4034", gelir: "4035", denge: "4036" },
      ddk: pick(ddkList, curYear) || { gider: "4038", gelir: "4039" },
    },
    prev: {
      my: pick(myList, prevYear),
      gb: pick(gbList, prevYear),
      ob: pick(obList, prevYear),
    },
  };
}

async function fetchFolderFiles(name, id, category) {
  if (!id) return [];
  const u = `https://muhasebat.hmb.gov.tr/portal/v2/files?name=${encodeURIComponent(name)}&id=${id}`;
  const res = await fetchJson(u);
  const contentHtml = res?.data?.content || "";
  return extractLinks(contentHtml, "https://muhasebat.hmb.gov.tr", /\.xlsx?$/i, 20, category);
}

async function fetchMuhasebatButce() {
  const pageUrl = "https://muhasebat.hmb.gov.tr/merkezi-yonetim-butce-istatistikleri";
  const apiUrl = "https://muhasebat.hmb.gov.tr/portal/v2/pages?slug=merkezi-yonetim-butce-istatistikleri";
  try {
    const { status, ok, data } = await fetchJson(apiUrl);
    if (!ok || !Array.isArray(data) || !data[0]?.content?.rendered) {
      return { ok: false, status, url: pageUrl, api_url: apiUrl, links: [] };
    }

    const tree = parseAllMuhasebatTrees(data[0].content.rendered);
    const jobs = [
      ["denge", "Bütçe Dengesi", tree.cur.my?.denge],
      ["gelir", "Bütçe Gelir Tabloları", tree.cur.my?.gelir],
      ["gider", "Bütçe Gider Tabloları", tree.cur.my?.gider],
      ["gb_gider", "Bütçe Gider Tabloları", tree.cur.gb?.gider],
      ["gb_gelir", "Bütçe Gelir Tabloları", tree.cur.gb?.gelir],
      ["ob_gider", "Bütçe Gider Tabloları", tree.cur.ob?.gider],
      ["ddk_gider", "Bütçe Gider Tabloları", tree.cur.ddk?.gider],
      ["prev_denge", "Bütçe Dengesi", tree.prev.my?.denge],
      ["prev_gider", "Bütçe Gider Tabloları", tree.prev.my?.gider],
      ["prev_gelir", "Bütçe Gelir Tabloları", tree.prev.my?.gelir],
      ["prev_gb_gider", "Bütçe Gider Tabloları", tree.prev.gb?.gider],
      ["prev_ob_gider", "Bütçe Gider Tabloları", tree.prev.ob?.gider],
    ];

    const results = await Promise.all(
      jobs.map(([cat, nm, id]) => fetchFolderFiles(nm, id, cat).catch(() => []))
    );
    const byCat = Object.fromEntries(jobs.map(([cat], i) => [cat, results[i]]));
    const pickUrl = (cat, pred) => (byCat[cat] || []).find((l) => pred(l.href + " " + l.text))?.href || null;

    const files = {
      my_denge:
        pickUrl("denge", (s) => /Denge-Tablosu/i.test(s) && !/Onceki-Yilla|Karsilastirmali/i.test(s)) ||
        byCat.denge?.[0]?.href ||
        null,
      my_gelir_detay2: pickUrl("gelir", (s) => /Detay2/i.test(s)) || byCat.gelir?.[0]?.href || null,
      my_gider_ekod4: pickUrl("gider", (s) => /Ekod4/i.test(s)),
      my_gider_fkod3: pickUrl("gider", (s) => /Fkod3/i.test(s)),
      my_gider_program: pickUrl("gider", (s) => /Program/i.test(s)),
      my_gider_ekofonk: pickUrl("gider", (s) => /Eko_Fonk/i.test(s)),
      gb_gelir_ekod4:
        pickUrl("gb_gelir", (s) => /Ay-Ici.*Ekod4|Tahsilat.*Ekod4/i.test(s) && !/Oranlari/i.test(s)) ||
        pickUrl("gb_gelir", (s) => /Ekod4/i.test(s) && !/Oranlari/i.test(s)) ||
        pickUrl("gb_gelir", (s) => /Ekod4/i.test(s)) ||
        byCat.gb_gelir?.[0]?.href ||
        null,
      gb_kurulus: pickUrl("gb_gider", (s) => /Kurulus-Bazinda/i.test(s)),
      ob_kurulus: pickUrl("ob_gider", (s) => /Kurulus-Bazinda/i.test(s)),
      ddk_kurulus: pickUrl("ddk_gider", (s) => /Kurulus-Bazinda/i.test(s)),
      prev_my_denge:
        pickUrl("prev_denge", (s) => /Denge-Tablosu/i.test(s) && !/Onceki-Yilla|Karsilastirmali/i.test(s)) ||
        byCat.prev_denge?.[0]?.href ||
        null,
      prev_my_gider_ekod4: pickUrl("prev_gider", (s) => /Ekod4/i.test(s)),
      prev_my_gider_fkod3: pickUrl("prev_gider", (s) => /Fkod3/i.test(s)),
      prev_my_gelir_detay2: pickUrl("prev_gelir", (s) => /Detay2/i.test(s)),
      prev_gb_kurulus: pickUrl("prev_gb_gider", (s) => /Kurulus-Bazinda/i.test(s)),
      prev_ob_kurulus: pickUrl("prev_ob_gider", (s) => /Kurulus-Bazinda/i.test(s)),
    };

    const links = [...(byCat.denge || []), ...(byCat.gelir || []), ...(byCat.gider || [])];

    return {
      ok: Boolean(files.my_denge),
      status,
      url: pageUrl,
      api_url: apiUrl,
      year: tree.year,
      prev_year: tree.prev_year,
      ids: {
        denge: tree.cur.my?.denge,
        gelir: tree.cur.my?.gelir,
        gider: tree.cur.my?.gider,
        gb_gider: tree.cur.gb?.gider,
        gb_gelir: tree.cur.gb?.gelir,
        ob_gider: tree.cur.ob?.gider,
        ddk_gider: tree.cur.ddk?.gider,
      },
      denge_xls_url: files.my_denge,
      files,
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
    let links = extractLinks(text, url, /202[567]|nakit|borç|borc|finansman|\.xlsx?|\.pdf/i, 40);
    if (links.length === 0) {
      const api = await fetchJson("https://www.hmb.gov.tr/portal/v2/pages?slug=kamu-finansmani-istatistikleri");
      const rendered = Array.isArray(api?.data) ? api.data[0]?.content?.rendered || "" : "";
      if (rendered) {
        links = extractLinks(rendered, url, /202[567]|nakit|borç|borc|finansman|\.xlsx?|\.pdf/i, 40);
      }
    }
    const xls = links.filter((l) => /\.xlsx?$/i.test(l.href));
    const findXls = (re) => xls.find((l) => re.test(l.href + " " + l.text))?.href || null;
    return {
      ok: links.length > 0,
      status,
      url,
      files: {
        borc_doviz_faiz: findXls(/Doviz-Faiz_Yapisi|Döviz-Faiz/i),
        borc_vade: findXls(/Vadeye_Kalan_Ortalama|Ortalama_Suresi/i),
        borc_enstruman: findXls(/Enstruman_Dagilimi/i),
        nakit_denge: findXls(/Nakit|Hazine_Nakit/i),
      },
      links: links.slice(0, 16),
    };
  } catch (err) {
    return { ok: false, url, error: err?.message || String(err), links: [] };
  }
}

/**
 * Resmî Gazete & SBB Bütçe Kanunları takipçisi:
 * Yeni yılın Merkezi Yönetim Bütçe Kanunu veya Kesin Hesap Kanunu Resmî Gazete'de
 * ya da SBB'de yayımlandığı saat otomatik tespit eder.
 */
async function fetchBudgetLawWatch() {
  const nowYear = new Date(Date.now() + 3 * 3600 * 1000).getUTCFullYear();
  const targetYear = nowYear + 1; // Aralık 2026 -> 2027 Bütçe Kanunu
  const rgUrl = "https://www.resmigazete.gov.tr/";
  const sbbUrl = "https://www.sbb.gov.tr/merkezi-yonetim-butce-kanunlari/";
  const out = {
    ok: false,
    target_year: String(targetYear),
    rg_url: rgUrl,
    sbb_url: sbbUrl,
    rg_hit: false,
    rg_titles: [],
    sbb_published: false,
    sbb_links: [],
  };
  try {
    const [rgRes, sbbRes] = await Promise.all([
      fetchText(rgUrl).catch(() => ({ ok: false, text: "" })),
      fetchText(sbbUrl).catch(() => ({ ok: false, text: "" })),
    ]);
    if (rgRes.ok && rgRes.text) {
      out.ok = true;
      const plain = stripTags(rgRes.text.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " "));
      const rgRe = new RegExp(`(?:${targetYear}|${nowYear})\\s+Yılı\\s+Merkezi\\s+Yönetim\\s+Bütçe\\s+Kanunu|Merkezi\\s+Yönetim\\s+Kesin\\s+Hesap\\s+Kanunu|\\b760[01]\\b`, "gi");
      const hits = [...plain.matchAll(rgRe)].map((m) => plain.slice(Math.max(0, m.index - 20), Math.min(plain.length, m.index + 120)).trim());
      if (hits.length) {
        out.rg_hit = true;
        out.rg_titles = [...new Set(hits)].slice(0, 5);
      }
    }
    if (sbbRes.ok && sbbRes.text) {
      out.ok = true;
      const lawRe = new RegExp(`(?:^|[^\\d])${targetYear}\\s+Yılı\\s+(?:Merkezi\\s+Yönetim\\s+)?Bütçe\\s+Kanunu`, "i");
      const uploadRe = new RegExp(`uploads/${nowYear}/12/[^"']*${targetYear}[^"']*\\.(?:xlsx?|pdf)`, "gi");
      const sbbMatches = [...sbbRes.text.matchAll(uploadRe)].map((m) => m[0]);
      const links = extractLinks(sbbRes.text, sbbUrl, new RegExp(`${targetYear}.*Bütçe\\s+Kanunu|${targetYear}-Yili-.*Butce`, "i"), 10);
      if (lawRe.test(stripTags(sbbRes.text)) || sbbMatches.length > 0 || links.length > 0) {
        out.sbb_published = true;
        out.sbb_links = links.slice(0, 8);
      }
    }
  } catch (err) {
    out.error = err?.message || String(err);
  }
  return out;
}

async function main() {
  let existing = null;
  if (fs.existsSync(OUT_PATH)) {
    try {
      existing = JSON.parse(fs.readFileSync(OUT_PATH, "utf8"));
    } catch {}
  }

  const [fx, muhasebat, hmbKamu, tcmbCpi, budgetLaw] = await Promise.all([
    fetchTcmbFx(),
    fetchMuhasebatButce(),
    fetchHmbKamuFinansmani(),
    fetchTcmbCpi(),
    fetchBudgetLawWatch(),
  ]);

  const keepValid = (next, prev) => (!next?.ok && prev?.ok ? prev : next);

  const newPayload = {
    fx: keepValid(fx, existing?.fx),
    cpi: keepValid(tcmbCpi, existing?.cpi),
    sources: {
      muhasebat_butce: keepValid(muhasebat, existing?.sources?.muhasebat_butce),
      hmb_kamu_finansmani: keepValid(hmbKamu, existing?.sources?.hmb_kamu_finansmani),
      butce_kanunu_takip: keepValid(budgetLaw, existing?.sources?.butce_kanunu_takip),
    },
  };

  const oldPayload = existing
    ? { fx: existing.fx, cpi: existing.cpi, sources: existing.sources }
    : null;

  const changed = !oldPayload || JSON.stringify(newPayload) !== JSON.stringify(oldPayload);

  if (changed) {
    fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
    const out = {
      checked_at: new Date().toISOString(),
      ...newPayload,
    };
    fs.writeFileSync(OUT_PATH, JSON.stringify(out, null, 2) + "\n", "utf8");
    const fCnt = Object.values(out.sources.muhasebat_butce?.files || {}).filter(Boolean).length;
    console.log(`✓ data/canli-durum.json güncellendi (${fCnt} HMB Muhasebat dosyası, TCMB FX ${out.fx?.tarih}, TÜFE ${out.cpi?.latest?.period}=${out.cpi?.latest?.yoy}%).`);
  } else {
    console.log("Veri değişikliği yok; data/canli-durum.json değiştirilmedi.");
  }
}

main().catch((err) => {
  console.error("auto-fetch-tr uyarı:", err?.message || err);
  process.exit(0);
});
