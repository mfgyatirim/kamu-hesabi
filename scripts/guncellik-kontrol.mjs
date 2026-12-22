#!/usr/bin/env node
/**
 * Kamu Hesabı — Resmi Veri Güncellik Kontrol Aracı
 *
 * Kullanım:
 *   node scripts/guncellik-kontrol.mjs
 *   node scripts/guncellik-kontrol.mjs --tarih=2026-12-15
 *   node scripts/guncellik-kontrol.mjs --json
 *   node scripts/guncellik-kontrol.mjs --sync-bildirim
 *
 * Yaptıkları:
 *   1. takvim.html içindeki resmi/tahmini veri yayın takvimini (veriTakvimi) okur.
 *   2. kh.js içindeki sayfa bazlı son güncelleme tarihlerini (UPD) okur.
 *   3. Tarihi gelmiş ama ilgili sayfası henüz güncellenmemiş resmi yayınları listeler.
 *   4. Önümüzdeki 7 gün ve 30 gün içindeki kritik veri açıklamalarını gösterir.
 *   5. --sync-bildirim verilirse data/bildirim.json içindeki yaklaşan yayınları günceller.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const TAKVIM_PATH = path.join(ROOT, "takvim.html");
const KH_PATH = path.join(ROOT, "kh.js");
const BILDIRIM_PATH = path.join(ROOT, "data", "bildirim.json");

const args = process.argv.slice(2);
const tarihArg = args.find((a) => a.startsWith("--tarih="));
const asJson = args.includes("--json");
const asMd = args.includes("--markdown");
const syncBildirim = args.includes("--sync-bildirim");

// Istanbul (+03:00) local date so 00:00–02:59 TRT checks use the correct calendar day
const TODAY = tarihArg ? tarihArg.slice(8) : new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);

function daysDiff(isoA, isoB) {
  const a = new Date(isoA + "T00:00:00Z").getTime();
  const b = new Date(isoB + "T00:00:00Z").getTime();
  return Math.round((a - b) / 86400000);
}

// 1. Önce yerel özel arşivdeki tam takvimi (resmi URL'lerle) dene, yoksa takvim.html'den oku
const ARCHIVE_TAKVIM = path.resolve(ROOT, "..", "kamu-hesabi-kaynaklar-arsiv", "takvim-kaynaklari.json");
let veriTakvimi;
if (fs.existsSync(ARCHIVE_TAKVIM)) {
  veriTakvimi = JSON.parse(fs.readFileSync(ARCHIVE_TAKVIM, "utf8"));
} else {
  const takvimHtml = fs.readFileSync(TAKVIM_PATH, "utf8");
  const tvMatch = takvimHtml.match(/const\s+veriTakvimi\s*=\s*(\[[\s\S]*?\n\]);/);
  if (!tvMatch) {
    console.error("Hata: takvim.html içinde veriTakvimi bulunamadı.");
    process.exit(1);
  }
  veriTakvimi = vm.runInNewContext(tvMatch[1]);
}

// 2. Parse UPD from kh.js + live auto-sync status from data/hmb-aylik.json
const khCode = fs.readFileSync(KH_PATH, "utf8");
const updMatch = khCode.match(/\/\*UPD\*\/([\s\S]*?)\/\*UPD\*\//);
const UPD = updMatch ? JSON.parse(updMatch[1]) : {};
const HMB_PATH = path.join(ROOT, "data", "hmb-aylik.json");
let hmbLive = null;
try { if (fs.existsSync(HMB_PATH)) hmbLive = JSON.parse(fs.readFileSync(HMB_PATH, "utf8")); } catch {}
const hmbSyncDate = (hmbLive && hmbLive.parsed_at ? hmbLive.parsed_at.slice(0, 10) : "") || "";

// 3. Classify releases relative to TODAY
const guncellemeGerekli = [];
const bugun = [];
const gelecek7Gun = [];
const gelecek30Gun = [];

for (const item of veriTakvimi) {
  const diff = daysDiff(item.tarih, TODAY);
  const pageFile = (item.sayfa || "index").replace(/\.html$/, "") + ".html";
  let lastUpdated = UPD[pageFile] || "2026-12-09";
  if (hmbLive && hmbSyncDate && hmbSyncDate > lastUpdated) {
    const [iy, im] = item.tarih.slice(0, 7).split("-").map(Number);
    const prevYm = im === 1 ? `${iy - 1}-12` : `${iy}-${String(im - 1).padStart(2, "0")}`;
    const isBud = /bütçe gerçekleşme|merkezi yönetim bütçe|muhasebat/i.test(item.ad || "") && hmbLive.year && `${hmbLive.year}-${String(hmbLive.months_count || 0).padStart(2, "0")}` >= prevYm;
    const isCpi = /tüfe|enflasyon/i.test(item.ad || "") && hmbLive.live_macro?.cpi_period && hmbLive.live_macro.cpi_period >= prevYm;
    const isBorc = /merkezi yönetim borç stoku/i.test(item.ad || "") && hmbLive.borc?.stok_ym && hmbLive.borc.stok_ym >= prevYm;
    if (isBud || isCpi || isBorc) lastUpdated = hmbSyncDate;
  }
  const row = {
    tarih: item.tarih,
    gunFarki: diff,
    ad: item.ad,
    kurum: item.kurum,
    durum: item.durum,
    sayfa: pageFile,
    sayfaSonGuncelleme: lastUpdated,
    kaynak: item.kaynak,
  };

  if (diff === 0) {
    bugun.push(row);
    if (lastUpdated < item.tarih) guncellemeGerekli.push(row);
  } else if (diff < 0 && lastUpdated < item.tarih) {
    // Yayın tarihi geçmiş ama ilgili sayfa o tarihten sonra güncellenmemiş
    guncellemeGerekli.push(row);
  } else if (diff > 0 && diff <= 7) {
    gelecek7Gun.push(row);
  } else if (diff > 7 && diff <= 30) {
    gelecek30Gun.push(row);
  }
}

// 3b. Resmî Gazete / SBB yeni Bütçe Kanunu yayını tespit edildiyse otomatik ekle
if (hmbLive?.butce_kanunu && (hmbLive.butce_kanunu.rg_hit || hmbLive.butce_kanunu.sbb_published)) {
  const ty = hmbLive.butce_kanunu.target_year || "2027";
  const already = guncellemeGerekli.some((r) => new RegExp(`${ty}.*Bütçe Kanunu`, "i").test(r.ad || ""));
  if (!already && (UPD["index.html"] || "") < TODAY) {
    guncellemeGerekli.unshift({
      tarih: TODAY,
      gunFarki: 0,
      ad: `${ty} Yılı Merkezi Yönetim Bütçe Kanunu (Resmî Gazete / SBB yayını tespit edildi)`,
      kurum: "TBMM / Resmî Gazete / SBB",
      durum: "Canlı Tespit",
      sayfa: "index.html",
      sayfaSonGuncelleme: UPD["index.html"] || "2026-12-22",
      kaynak: hmbLive.butce_kanunu.rg_hit ? hmbLive.butce_kanunu.rg_url : hmbLive.butce_kanunu.sbb_url,
    });
  }
}

// Optional: update data/bildirim.json "yaklasan" list
if (syncBildirim && fs.existsSync(BILDIRIM_PATH)) {
  const b = JSON.parse(fs.readFileSync(BILDIRIM_PATH, "utf8"));
  const nextItems = [...bugun, ...gelecek7Gun, ...gelecek30Gun]
    .filter((r) => !/Hazine iç borçlanma ihalesi/i.test(r.ad))
    .slice(0, 4)
    .map((r) => ({
      tarih: r.tarih,
      ad: r.ad.replace(/\s*–.*$/, "").slice(0, 72),
      kurum: r.kurum,
      sayfa: r.sayfa,
    }));
  b.yaklasan = nextItems;
  fs.writeFileSync(BILDIRIM_PATH, JSON.stringify(b, null, 2) + "\n", "utf8");
}

const report = {
  kontrolTarihi: TODAY,
  toplamTakvimKaydi: veriTakvimi.length,
  guncellemeGerekliSayisi: guncellemeGerekli.length,
  guncellemeGerekli,
  bugun,
  gelecek7Gun,
  gelecek30GunSayisi: gelecek30Gun.length,
};

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
  process.exit(0);
}

if (asMd) {
  const lines = [`## Kamu Hesabı — Otomatik Veri Güncellik Hatırlatıcısı (${TODAY})`, ""];
  if (guncellemeGerekli.length > 0) {
    lines.push(`### Güncellenmesi Gereken Resmî Yayınlar (${guncellemeGerekli.length})`, "");
    for (const r of guncellemeGerekli) {
      lines.push(`- [ ] **${r.tarih}** · **${r.kurum}** — ${r.ad} (\`${r.sayfa}\`, son güncelleme: ${r.sayfaSonGuncelleme})`);
    }
    lines.push("");
  } else {
    lines.push("Bugün itibarıyla gecikmiş resmî veri güncellemesi bulunmuyor.", "");
  }
  if (gelecek7Gun.length > 0) {
    lines.push(`### Önümüzdeki 7 Günde Açıklanacak Veriler (${gelecek7Gun.length})`, "");
    for (const r of gelecek7Gun) {
      lines.push(`- **${r.tarih}** · **${r.kurum}** — ${r.ad} (\`${r.sayfa}\`)`);
    }
    lines.push("");
  }
  lines.push(`---`, `_Bu hatırlatma GitHub Actions tarafından otomatik oluşturuldu. Yeni verileri işledikten sonra \`node scripts/build.mjs\` çalıştırıp \`main\` dalına gönderebilirsiniz._`);
  console.log(lines.join("\n"));
  process.exit(0);
}

console.log(`\n=== KAMU HESABI VERİ GÜNCELLİK RAPORU (${TODAY}) ===`);
console.log(`Takvimdeki toplam kayıt: ${veriTakvimi.length}`);

if (guncellemeGerekli.length > 0) {
  console.log(`\n[!] GÜNCELLEME GEREKLİ (${guncellemeGerekli.length} resmi yayın açıklandı / bugün açıklanıyor):`);
  for (const r of guncellemeGerekli) {
    console.log(`  - ${r.tarih} | ${r.kurum} | ${r.ad}`);
    console.log(`    Etkilenen sayfa: ${r.sayfa} (son güncelleme: ${r.sayfaSonGuncelleme})`);
    console.log(`    Kaynak: ${r.kaynak}`);
  }
} else {
  console.log("\n[✓] Bugün itibarıyla bekleyen / gecikmiş resmi veri güncellemesi yok!");
}

if (gelecek7Gun.length > 0) {
  console.log(`\n[→] ÖNÜMÜZDEKİ 7 GÜNDE GELECEK VERİLER (${gelecek7Gun.length}):`);
  for (const r of gelecek7Gun) {
    const gun = r.gunFarki === 1 ? "Yarın" : `${r.gunFarki} gün sonra`;
    console.log(`  - ${r.tarih} (${gun}) | ${r.kurum} | ${r.ad} -> ${r.sayfa}`);
  }
}

console.log(`\n[i] Önümüzdeki 8–30 gün içinde toplam ${gelecek30Gun.length} ek resmi veri yayını var.`);
console.log("    İpucu: Yeni veri ekledikten sonra 'node scripts/build.mjs' çalıştırın.\n");
