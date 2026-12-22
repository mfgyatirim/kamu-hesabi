#!/usr/bin/env python3
"""
HMB Muhasebat & HMB Kamu Finansmanı Tam Otomatik Excel Ayrıştırıcısı (v2 — Tüm Site Motoru)
===========================================================================================
data/canli-durum.json içindeki tüm resmî HMB .xls dosyalarını indirir ve
64 sayfanın tamamını canlı güncelleyen tek kaynak dosyasını (data/hmb-aylik.json) üretir:
  1. Merkezi Yönetim Bütçe Dengesi (aylık + kümülatif + başlangıç ödeneği + önceki yıl YoY)
  2. Gelir Detay2 + Genel Bütçe Gelir Ekod4 (tüm ana vergi, harç, ceza, taşınmaz, fon kalemleri)
  3. Gider Ekod4 (tasarruf, kamulaştırma, kamu bankaları faiz farkı, tarım, SGK, BES, gizli hizmet)
  4. Fonksiyonel Fkod3 (savunma, güvenlik, çevre, konut, sağlık, kültür/din, eğitim + alt düzeyler)
  5. Program Sınıflandırması (afet, hukuk, yoksulluk, ulaştırma, kültür/din, çevre)
  6. Kuruluş Bazında Ödenek & Harcamalar (GB + OB + DDK: 230+ aktif kurum + 128 üniversite)
  7. HMB Kamu Finansmanı Borç Stoku (.xls: toplam TL, iç/dış borç, döviz payı %, ortalama vade)

Yalnızca Python 3.12 standart kütüphanesi + xlrd kullanır (GitHub Actions ubuntu-latest uyumlu).
"""

from __future__ import annotations

import datetime as dt
import json
import re
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import xlrd
import xlrd.biffh
import xlrd.timemachine


def _safe_unicode(b: bytes, enc: str) -> str:
    try:
        return b.decode(enc)
    except UnicodeDecodeError:
        return b.decode(enc, errors="replace")


xlrd.timemachine.unicode = _safe_unicode
xlrd.biffh.unicode = _safe_unicode

ROOT = Path(__file__).resolve().parent.parent
CANLI_PATH = ROOT / "data" / "canli-durum.json"
OUT_PATH = ROOT / "data" / "hmb-aylik.json"
UA = "Mozilla/5.0 (compatible; KamuHesabiBot/2.0; +https://mfgyatirim.github.io/kamu-hesabi/)"

TR_MONTHS = [
    ("OCAK", "OCAK"),
    ("SUBAT", "ŞUBAT"),
    ("MART", "MART"),
    ("NISAN", "NİSAN"),
    ("MAYIS", "MAYIS"),
    ("HAZIRAN", "HAZİRAN"),
    ("TEMMUZ", "TEMMUZ"),
    ("AGUSTOS", "AĞUSTOS"),
    ("EYLUL", "EYLÜL"),
    ("EKIM", "EKİM"),
    ("KASIM", "KASIM"),
    ("ARALIK", "ARALIK"),
]
NORM_TO_DISP = dict(TR_MONTHS)
NORM_MONTH_NAMES = [m[0] for m in TR_MONTHS]

TR_TRANS = str.maketrans({
    "İ": "I", "I": "I", "ı": "I", "i": "I",
    "Ş": "S", "ş": "S",
    "Ğ": "G", "ğ": "G",
    "Ü": "U", "ü": "U",
    "Ö": "O", "ö": "O",
    "Ç": "C", "ç": "C",
})


def norm_tr(s: object) -> str:
    txt = str(s or "").strip().translate(TR_TRANS).upper()
    return re.sub(r"\s+", " ", txt).strip()


def clean_label(s: object) -> str:
    n = norm_tr(s)
    n = re.sub(r"^(?:[IVX]+|[A-Z]|\d+)\s*[\.\)\-]\s*", "", n)
    return re.sub(r"\s+", " ", n).strip()


def to_float(val: object) -> float | None:
    if val is None or isinstance(val, bool):
        return None
    if isinstance(val, (int, float)):
        return float(val)
    s = str(val).strip()
    if not s or s in {"-", "—", "..", "...", "N/A"}:
        return None
    if "," in s and "." in s:
        if s.rfind(",") > s.rfind("."):
            s = s.replace(".", "").replace(",", ".")
        else:
            s = s.replace(",", "")
    elif "," in s:
        s = s.replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return None


def r2(v: float) -> float:
    return round(float(v), 2)


def r3(v: float) -> float:
    return round(float(v), 3)


def download_wb(url: str | None) -> xlrd.Book | None:
    if not url:
        return None
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=25) as resp:
            raw = resp.read()
        return xlrd.open_workbook(file_contents=raw)
    except Exception as exc:
        print(f"  [UYARI] .xls indirilemedi/açılamadı ({url.split('/')[-1]}): {exc}")
        return None


def detect_unit_divisor(sheet: xlrd.sheet.Sheet) -> tuple[float, str]:
    for r in range(min(15, sheet.nrows)):
        for c in range(min(22, sheet.ncols)):
            raw = str(sheet.cell_value(r, c) or "").strip()
            if not raw:
                continue
            n = norm_tr(raw)
            if "BIN TL" in n or "BIN TURK LIRASI" in n or "(BIN TL)" in n:
                return 1_000_000.0, raw
            if "MILYON TL" in n or "MILYON TURK LIRASI" in n:
                return 1_000.0, raw
            if "MILYAR TL" in n:
                return 1.0, raw
            if n in {"TL", "(TL)", "TURK LIRASI"}:
                return 1_000_000_000.0, raw
    return 1_000_000.0, "Varsayılan Bin TL"


def find_header_row(sheet: xlrd.sheet.Sheet):
    best = None
    for r in range(min(30, sheet.nrows)):
        month_cols = {}
        total_cols = []
        bud_cols = []
        for c in range(sheet.ncols):
            n = norm_tr(sheet.cell_value(r, c))
            if not n:
                continue
            matched_month = False
            for mn in NORM_MONTH_NAMES:
                if n == mn or re.match(rf"^{mn}(?:\b|\s|\()", n):
                    if mn not in month_cols:
                        month_cols[mn] = c
                    matched_month = True
                    break
            if matched_month:
                continue
            if any(k in n for k in ["BASLANGIC ODENEGI", "BUTCE ODENEGI", "BUTCE HEDEFI", "ODENEK", "TAHMIN"]) and "ORAN" not in n and "%" not in n:
                bud_cols.append(c)
            elif (
                any(k in n for k in ["TOPLAM", "KUMULATIF", "GERCEKLESME TOPLAMI"])
                and "ODENEK" not in n
                and "HEDEF" not in n
                and "ONCEKI" not in n
                and "TAHMIN" not in n
                and "ORAN" not in n
                and "%" not in n
            ):
                total_cols.append(c)
        if len(month_cols) >= 3:
            if best is None or len(month_cols) > len(best[1]):
                best = (r, month_cols, total_cols, bud_cols)
    return best


def match_denge_metric(label: str) -> str | None:
    if not label:
        return None
    cl = clean_label(label)
    if "FAIZ HARIC" in cl and ("GIDER" in cl or "HARCAMA" in cl or cl == "FAIZ HARIC"):
        return "faiz_haric"
    if (
        "BUTCE GIDERLERI" in cl
        or "TOPLAM GIDERLER" in cl
        or "TOPLAM HARCAMA" in cl
        or cl in {"GIDERLER", "HARCAMALAR"}
    ) and "FAIZ HARIC" not in cl and "GENEL BUTCE" not in cl and "OZEL BUTCE" not in cl:
        return "gider"
    if cl.startswith("PERSONEL GIDERLERI") or cl == "PERSONEL GIDERLERI":
        return "personel"
    if "DEVLET PRIM" in cl or ("SOSYAL GUV" in cl and "PRIM" in cl) or ("SGK" in cl and "PRIM" in cl):
        return "sgk_primi"
    if cl.startswith("MAL VE HIZMET ALIM"):
        return "mal_hizmet"
    if cl.startswith("CARI TRANSFERLER") or cl == "CARI TRANSFERLER":
        return "cari_transfer"
    if cl.startswith("SERMAYE GIDERLERI") or cl == "SERMAYE GIDERLERI":
        return "sermaye"
    if cl.startswith("SERMAYE TRANSFERLERI") or cl == "SERMAYE TRANSFERLERI":
        return "sermaye_transfer"
    if cl.startswith("BORC VERME") or cl == "BORC VERME":
        return "borc_verme"
    if (
        cl.startswith("FAIZ GIDERLERI")
        or cl.startswith("FAIZ HARCAMA")
        or cl in {"FAIZ GIDERLERI", "FAIZ HARCAMALARI", "FAIZ"}
    ) and "HARIC" not in cl and "DISI" not in cl:
        return "faiz"
    if (
        "BUTCE GELIRLERI" in cl
        or "TOPLAM GELIRLER" in cl
        or cl == "GELIRLER"
    ) and "GENEL BUTCE" not in cl and "OZEL BUTCE" not in cl and "VERGI" not in cl and "DISI" not in cl:
        return "gelir"
    if (cl.startswith("VERGI GELIRLERI") or cl == "VERGI GELIRLERI") and "DISI" not in cl and "MAHALLI" not in cl:
        return "vergi"
    if "VERGI DISI GELIR" in cl:
        return "vergi_disi"
    if "FAIZ DISI" in cl and ("DENGE" in cl or "FAZLA" in cl or "ACIK" in cl):
        return "faiz_disi_denge"
    if "BUTCE DENGESI" in cl and "FAIZ DISI" not in cl and "HEDEF" not in cl and "ORAN" not in cl:
        return "denge"
    return None


def parse_denge_book(wb: xlrd.Book | None, max_months: int | None = None):
    if wb is None:
        return None
    target = None
    for idx in range(wb.nsheets):
        sh = wb.sheet_by_index(idx)
        hdr = find_header_row(sh)
        if hdr:
            target = (sh, hdr)
            break
    if not target:
        return None
    sheet, (hdr_row, month_cols, total_cols, bud_cols) = target
    divisor, unit_raw = detect_unit_divisor(sheet)
    first_m_col = min(month_cols.values())

    rows_data: dict[str, tuple[int, str]] = {}
    for r in range(hdr_row + 1, sheet.nrows):
        lbl = " ".join(str(sheet.cell_value(r, c) or "").strip() for c in range(min(3, first_m_col))).strip()
        if not lbl:
            continue
        m = match_denge_metric(lbl)
        if m and m not in rows_data:
            rows_data[m] = (r, lbl)

    if "gider" not in rows_data or "gelir" not in rows_data:
        return None

    monthly: dict[str, dict[str, float]] = {}
    active_months: list[str] = []
    for idx_m, mn in enumerate(NORM_MONTH_NAMES):
        if max_months is not None and idx_m >= max_months:
            break
        if mn not in month_cols:
            continue
        col = month_cols[mn]
        gv = to_float(sheet.cell_value(rows_data["gider"][0], col))
        rv = to_float(sheet.cell_value(rows_data["gelir"][0], col))
        if gv is None or rv is None or (abs(gv) < 1e-9 and abs(rv) < 1e-9):
            continue
        disp = NORM_TO_DISP[mn]
        active_months.append(disp)
        m_obj: dict[str, float] = {}
        for metric, (r_idx, _) in rows_data.items():
            raw_v = to_float(sheet.cell_value(r_idx, col))
            if raw_v is not None:
                m_obj[metric] = r2(raw_v / divisor)
        monthly[disp] = m_obj

    if not active_months:
        return None

    sum_gider = sum(monthly[m].get("gider", 0.0) for m in active_months)
    valid_total_col = None
    if max_months is None:
        for tc in reversed(total_cols):
            tot_g = to_float(sheet.cell_value(rows_data["gider"][0], tc))
            if tot_g is not None:
                tot_g_mr = tot_g / divisor
                if sum_gider > 0 and abs(tot_g_mr - sum_gider) / sum_gider < 0.05:
                    valid_total_col = tc
                    break

    ytd: dict[str, float] = {}
    bud: dict[str, float] = {}
    bud_col = bud_cols[0] if bud_cols else None
    for metric, (r_idx, _) in rows_data.items():
        if valid_total_col is not None:
            tot_raw = to_float(sheet.cell_value(r_idx, valid_total_col))
            if tot_raw is not None:
                ytd[metric] = r2(tot_raw / divisor)
        if metric not in ytd:
            vals = [monthly[m][metric] for m in active_months if metric in monthly[m]]
            if vals:
                ytd[metric] = r2(sum(vals))
        if bud_col is not None:
            bv = to_float(sheet.cell_value(r_idx, bud_col))
            if bv is not None and abs(bv) > 1e-9:
                bud[metric] = r2(bv / divisor)

    return {
        "unit_detected": unit_raw,
        "latest_month": active_months[-1],
        "months_count": len(active_months),
        "parsed_rows_count": len(rows_data),
        "ytd_source": f"col_{valid_total_col}" if valid_total_col is not None else "sum_monthly",
        "ytd": ytd,
        "bud": bud,
        "monthly": monthly,
    }


def _extract_month_sum(sheet, r_idx: int, month_cols: dict[str, int], months_n: int, divisor: float) -> tuple[float, float]:
    vals = []
    for i in range(months_n):
        mn = NORM_MONTH_NAMES[i]
        if mn in month_cols:
            v = to_float(sheet.cell_value(r_idx, month_cols[mn])) or 0.0
            vals.append(v / divisor)
    return sum(vals), (vals[-1] if vals else 0.0)


def _norm_code_seg(val: object) -> str:
    if isinstance(val, (int, float)) and not isinstance(val, bool):
        return str(int(round(val)))
    s = str(val or "").strip()
    if not s:
        return ""
    if re.match(r"^\d+(?:\.0+)?$", s):
        return str(int(float(s)))
    return s


def parse_ekod4(wb: xlrd.Book | None, months_n: int) -> dict[str, dict]:
    if wb is None:
        return {}
    sh = wb.sheet_by_index(0)
    hdr = find_header_row(sh)
    if not hdr:
        return {}
    hdr_row, month_cols, _, bud_cols = hdr
    divisor, _ = detect_unit_divisor(sh)
    first_m_col = min(month_cols.values())
    name_col = first_m_col - 1
    code_start = max(0, name_col - 4)
    bud_col = bud_cols[0] if bud_cols else None
    out = {}
    for r in range(hdr_row + 1, sh.nrows):
        segs = [_norm_code_seg(sh.cell_value(r, c)) for c in range(code_start, name_col)]
        while len(segs) > 1 and segs[-1] in {"0", ""}:
            segs.pop()
        key = ".".join(segs)
        name = str(sh.cell_value(r, name_col) or "").strip()
        if not key and not name:
            continue
        ytd_v, last_v = _extract_month_sum(sh, r, month_cols, months_n, divisor)
        bud_v = (to_float(sh.cell_value(r, bud_col)) or 0.0) / divisor if bud_col is not None else 0.0
        rec = {"name": name, "ytd": r3(ytd_v), "last": r3(last_v), "bud": r3(bud_v)}
        if key in {"5.2.40.3", "5.2.40.4", "5.1.20.4", "6.1.40"}:
            ms = []
            for i in range(months_n):
                mn = NORM_MONTH_NAMES[i]
                ms.append(r3((to_float(sh.cell_value(r, month_cols[mn])) or 0.0) / divisor) if mn in month_cols else 0.0)
            rec["m"] = ms
        out[key] = rec
    return out


def parse_fkod3(wb: xlrd.Book | None, months_n: int) -> dict[str, dict]:
    if wb is None:
        return {}
    sh = wb.sheet_by_index(0)
    hdr = find_header_row(sh)
    if not hdr:
        return {}
    hdr_row, month_cols, _, bud_cols = hdr
    divisor, _ = detect_unit_divisor(sh)
    first_m_col = min(month_cols.values())
    name_col = first_m_col - 1
    code_start = max(0, name_col - 3)
    bud_col = bud_cols[0] if bud_cols else None
    out = {}
    for r in range(hdr_row + 1, sh.nrows):
        segs = [_norm_code_seg(sh.cell_value(r, c)) for c in range(code_start, name_col)]
        while len(segs) > 1 and segs[-1] in {"0", ""}:
            segs.pop()
        key = ".".join(segs)
        name = str(sh.cell_value(r, name_col) or "").strip()
        if not key:
            continue
        ytd_v, last_v = _extract_month_sum(sh, r, month_cols, months_n, divisor)
        bud_v = (to_float(sh.cell_value(r, bud_col)) or 0.0) / divisor if bud_col is not None else 0.0
        out[key] = {"name": name, "ytd": r3(ytd_v), "last": r3(last_v), "bud": r3(bud_v)}
    return out


def parse_program(wb: xlrd.Book | None, months_n: int) -> dict[str, dict]:
    if wb is None:
        return {}
    sh = wb.sheet_by_index(0)
    hdr = find_header_row(sh)
    if not hdr:
        return {}
    hdr_row, month_cols, _, bud_cols = hdr
    divisor, _ = detect_unit_divisor(sh)
    first_m_col = min(month_cols.values())
    bud_col = bud_cols[0] if bud_cols else None
    targets = {
        "afet_sehircilik": "SEHIRCILIK VE RISK ODAKLI",
        "hukuk_adalet": "HUKUK VE ADALET",
        "yoksulluk": "YOKSULLUKLA MUCADELE VE SOSYAL YARDIMLASMA",
        "karayolu": "KARAYOLU ULASIMI",
        "demiryolu": "DEMIRYOLU ULASIMI",
        "denizyolu": "DENIZYOLU ULASIMI",
        "kombine": "KOMBINE TASIMACILIK",
        "din_hizmetleri": "DIN HIZMETLERI VE YAYGIN DIN",
        "milli_kultur": "MILLI KULTUR",
        "spor": "SPORUN GELISTIRILMESI",
        "sanat_kultur": "SANAT VE KULTUR EKONOMISI",
        "genclik": "GENCLIK",
        "turizm": "TURIZMIN GELISTIRILMESI",
        "cevre_koruma": "CEVRENIN KORUNMASI VE IKLIM",
    }
    out = {}
    for r in range(hdr_row + 1, sh.nrows):
        lbl = " ".join(str(sh.cell_value(r, c) or "").strip() for c in range(first_m_col)).strip()
        n = norm_tr(lbl)
        if not n:
            continue
        for k, pat in targets.items():
            if k in out:
                continue
            matched = (pat == "GENCLIK" and n.endswith("GENCLIK")) or (
                k == "cevre_koruma" and ("CEVRENIN KORUNMASI" in n or "IKLIM DEGISIKLIGI" in n)
            ) or (k == "karayolu" and ("KARAYOLU ULASIM" in n or "KARAYOLU ALTYAPI" in n)) or (pat in n)
            if matched:
                ytd_v, last_v = _extract_month_sum(sh, r, month_cols, months_n, divisor)
                bud_v = (to_float(sh.cell_value(r, bud_col)) or 0.0) / divisor if bud_col is not None else 0.0
                out[k] = {"ytd": r3(ytd_v), "last": r3(last_v), "bud": r3(bud_v)}
    return out


def parse_gelir_sheet(wb: xlrd.Book | None, months_n: int) -> list[dict]:
    if wb is None:
        return []
    sh = wb.sheet_by_index(0)
    hdr = find_header_row(sh)
    if not hdr:
        return []
    hdr_row, month_cols, _, bud_cols = hdr
    divisor, _ = detect_unit_divisor(sh)
    first_m_col = min(month_cols.values())
    bud_col = bud_cols[0] if bud_cols else None
    rows = []
    for r in range(hdr_row + 1, sh.nrows):
        lbl = " ".join(str(sh.cell_value(r, c) or "").strip() for c in range(first_m_col)).strip()
        if not lbl:
            continue
        ytd_v, last_v = _extract_month_sum(sh, r, month_cols, months_n, divisor)
        bud_v = (to_float(sh.cell_value(r, bud_col)) or 0.0) / divisor if bud_col is not None else 0.0
        rows.append({"name": lbl, "n": norm_tr(lbl), "ytd": r3(ytd_v), "last": r3(last_v), "bud": r3(bud_v)})
    return rows


def extract_gelir_metrics(detay2: list[dict], gb_ekod4: list[dict], prev_detay2: list[dict]) -> dict[str, dict]:
    def find_one(lst: list[dict], patterns: list[str], exclude: list[str] | None = None, pick_max: bool = False):
        matches = []
        for pat in patterns:
            for r in lst:
                cl = re.sub(r"^(?:(?:[A-Z0-9]+(?:\.[A-Z0-9]+)*)\s*[\.\)\-]\s*)+", "", r["n"]).strip()
                if re.search(pat, r["n"]) or re.search(pat, cl):
                    if exclude and any(ex in r["n"] for ex in exclude):
                        continue
                    matches.append(r)
        if not matches:
            return None
        return max(matches, key=lambda x: abs(x["ytd"])) if pick_max else matches[0]

    specs = [
        ("gelir_v", detay2, [r"^GELIR VERGISI$"], None, False),
        ("kurumlar_v", detay2, [r"^KURUMLAR VERGISI$"], None, False),
        ("dahilde_kdv", detay2, [r"DAHILDE ALINAN KATMA DEGER VERGISI$"], None, False),
        ("ithalde_kdv", detay2, [r"ITHALDE ALINAN KATMA DEGER VERGISI$"], None, False),
        ("otv_top", detay2, [r"^OZEL TUKETIM VERGISI$"], None, False),
        ("otv_petrol", detay2, [r"PETROL VE DOGALGAZ"], None, False),
        ("otv_motorlu", detay2, [r"MOTORLU TASIT ARACLARI"], None, True),
        ("otv_tutun", detay2, [r"TUTUN MAMULLERI"], None, False),
        ("otv_alkol", detay2, [r"ALKOLLU ICKILER"], None, False),
        ("otv_dayanikli", detay2, [r"DAYANIKLI TUKETIM VE DIGER"], None, False),
        ("bsmv", detay2, [r"BANKA VE SIGORTA MUAMELELERI VERGISI"], None, False),
        ("damga", detay2, [r"^DAMGA VERGISI$"], None, False),
        ("harclar", detay2, [r"^HARCLAR$"], None, False),
        ("oiv", detay2, [r"OZEL ILETISIM VERGISI"], None, False),
        ("gumruk", detay2, [r"^GUMRUK VERGILERI$"], None, False),
        ("tapu_harci", gb_ekod4, [r"TAPU HARC"], None, True),
        ("ek_mali_yuk", gb_ekod4, [r"EK MALI YUKUMLULUK"], None, True),
        ("trafik_cezasi", gb_ekod4, [r"TRAFIK PARA CEZALARI"], None, True),
        ("tasinmaz_satis", gb_ekod4, [r"^TASINMAZ SATIS GELIRLERI$"], None, True),
        ("arazi_satis", gb_ekod4, [r"^ARAZI SATISI$"], None, True),
        ("iki_b_satis", gb_ekod4, [r"2/B TASINMAZLARININ SATIS GELIRLERI"], None, True),
        ("tarim_arazi_satis", gb_ekod4, [r"HAZINEYE AIT TARIM ARAZILERININ SATIS.*6292"], None, True),
        ("yapi_kayit_satis", gb_ekod4, [r"YAPI KAYIT BELGELI TASINMAZ SATIS"], None, True),
        ("lojman_satis", gb_ekod4, [r"^LOJMAN SATIS GELIRLERI$"], None, True),
        ("arsa_satis", gb_ekod4, [r"^ARSA SATISI$"], None, True),
        ("ecrimisil", gb_ekod4, [r"^ECRIMISIL GELIRLERI$"], None, True),
        ("irtifak", gb_ekod4, [r"^IRTIFAK HAKKI GELIRLERI$"], None, True),
        ("kullanma_izni", gb_ekod4, [r"^KULLANMA IZNI GELIRLERI$"], None, True),
        ("hasilat_kar", gb_ekod4, [r"KIRAYA VER.*HAS.*KAR PAYI"], None, True),
        ("musadere", gb_ekod4, [r"TCK 54-55.*MUSADERE"], None, True),
        ("ozellestirme_fon", gb_ekod4, [r"DIGER CESITLI SERMAYE SATIS GELIRLERI"], None, True),
        ("kkdf", gb_ekod4, [r"KAYNAK KULLANIMINI DESTEKLEME FONU"], ["CEZA"], True),
        ("ozel_gelirler", gb_ekod4, [r"^OZEL GELIRLER$"], None, True),
        ("doner_sermaye_pay", gb_ekod4, [r"DONER SERMAYE.*HAZINE HISSESI|DONER SERMAYELI KURULUSLARDAN"], None, True),
        ("kamu_banka_temettu", gb_ekod4, [r"KAMU BANKALARINDAN ELDE EDILEN TEMETTU"], None, True),
        ("degerli_konut", gb_ekod4, [r"DEGERLI KONUT VERGISI"], None, True),
    ]
    out = {}
    for key, src_list, pats, excl, pmax in specs:
        hit = find_one(src_list, pats, excl, pick_max=pmax)
        if not hit:
            continue
        rec = {"ytd": hit["ytd"], "last": hit["last"], "bud": hit["bud"]}
        if src_list is detay2 and prev_detay2:
            ph = find_one(prev_detay2, pats, excl, pick_max=pmax)
            if ph:
                rec["prev"] = ph["ytd"]
        out[key] = rec
    return out


def parse_kurulus(wb: xlrd.Book | None, months_n: int, scope: str) -> dict[str, list]:
    if wb is None:
        return {}
    sh = wb.sheet_by_index(0)
    hdr = find_header_row(sh)
    if not hdr:
        return {}
    hdr_row, month_cols, _, bud_cols = hdr
    divisor, _ = detect_unit_divisor(sh)
    # Institutions stored in MİLYON TL (matching kurum-butce.html precision!)
    mn_div = divisor / 1000.0
    first_m_col = min(month_cols.values())
    bud_col = bud_cols[0] if bud_cols else None
    out = {}
    for r in range(hdr_row + 1, sh.nrows):
        lbl = " ".join(str(sh.cell_value(r, c) or "").strip() for c in range(first_m_col)).strip()
        n = norm_tr(lbl)
        if not lbl or any(skip in n for skip in ["TOPLAM", "GENEL BUTCE", "OZEL BUTCE", "DUZENLEYICI VE DENETLEYICI", "KURULUSLAR"]):
            continue
        ytd_mn, _ = _extract_month_sum(sh, r, month_cols, months_n, mn_div)
        bud_mn = (to_float(sh.cell_value(r, bud_col)) or 0.0) / mn_div if bud_col is not None else 0.0
        if ytd_mn <= 0 and bud_mn <= 0:
            continue
        out[lbl] = [round(ytd_mn, 1), round(bud_mn, 1), scope]
    return out


def parse_borc_books(wb_df: xlrd.Book | None, wb_vade: xlrd.Book | None) -> dict | None:
    """HMB Merkezi Yönetim Borç Stoku Döviz-Faiz (milyar TL & paylar) + Ortalama Vade ayrıştırıcısı."""
    borc: dict = {}
    if wb_df is not None:
        try:
            # Sheet 0 is the latest year (e.g. '2026', auto-rolls to '2027')
            sh = wb_df.sheet_by_index(0)
            yr_m = re.search(r"(202[5-9]|203\d)", str(sh.name or ""))
            yr_str = yr_m.group(1) if yr_m else "2026"
            # Dynamic column mapping from row 4 group headers + row 5 sub-headers
            # Standard HMB layout (Milyon TL):
            # col 5: İÇ BORÇ TOPLAM, col 8: DIŞ BORÇ TOPLAM, col 12: TL TOPLAM,
            # col 15: DÖVİZ TOPLAM, col 16/17/18: SABİT/DEĞİŞKEN/TÜFE, col 19: TOPLAM STOK
            div_to_bn = 1000.0
            for r_u in range(min(6, sh.nrows)):
                row_txt = " ".join(norm_tr(sh.cell_value(r_u, c)) for c in range(sh.ncols))
                if "BIN TL" in row_txt:
                    div_to_bn = 1_000_000.0
                    break
                if "MILYON TL" in row_txt:
                    div_to_bn = 1000.0
                    break
            col_ic, col_dis, col_tl, col_fx, col_tot = 5, 8, 12, 15, 19
            col_sab, col_deg, col_tuf = 16, 17, 18
            # Verify via header rows if present
            grp_row = None
            for r_h in range(min(8, sh.nrows)):
                r_txt = " ".join(norm_tr(sh.cell_value(r_h, c)) for c in range(sh.ncols))
                if "IC BORC" in r_txt and "DIS BORC" in r_txt and "TOPLAM STOK" in r_txt:
                    grp_row = r_h
                    break
            if grp_row is not None and grp_row + 1 < sh.nrows:
                cur_grp = ""
                for c in range(sh.ncols):
                    g = norm_tr(sh.cell_value(grp_row, c))
                    if g:
                        cur_grp = g
                    sub = norm_tr(sh.cell_value(grp_row + 1, c))
                    if "IC BORC" in cur_grp and sub == "TOPLAM":
                        col_ic = c
                    elif "DIS BORC" in cur_grp and sub == "TOPLAM":
                        col_dis = c
                    elif "TL STOK" in cur_grp and sub == "TOPLAM":
                        col_tl = c
                    elif "DOVIZ STOK" in cur_grp and sub == "TOPLAM":
                        col_fx = c
                    elif "TOPLAM STOK" in cur_grp:
                        if sub == "SABIT":
                            col_sab = c
                        elif sub == "DEGISKEN":
                            col_deg = c
                        elif "TUFE" in sub:
                            col_tuf = c
                        elif sub == "TOPLAM":
                            col_tot = c

            # Find latest populated month row (Ocak..Aralık)
            latest_row = None
            latest_month_idx = -1
            latest_month_disp = ""
            for r in range(min(sh.nrows, 25)):
                lbl_raw = " ".join(str(sh.cell_value(r, c) or "").strip() for c in range(min(2, sh.ncols))).strip()
                n_lbl = norm_tr(lbl_raw)
                if n_lbl in NORM_MONTH_NAMES:
                    tot_v = to_float(sh.cell_value(r, col_tot)) if col_tot < sh.ncols else None
                    if tot_v is not None and tot_v > 1000:
                        m_idx = NORM_MONTH_NAMES.index(n_lbl)
                        if m_idx >= latest_month_idx:
                            latest_month_idx = m_idx
                            latest_month_disp = lbl_raw
                            latest_row = r

            if latest_row is not None:
                def gv(c_idx):
                    v = to_float(sh.cell_value(latest_row, c_idx)) if c_idx < sh.ncols else None
                    return round(v / div_to_bn, 2) if v is not None else None

                tot = gv(col_tot)
                ic = gv(col_ic)
                dis = gv(col_dis)
                tl = gv(col_tl)
                fx = gv(col_fx)
                sab = gv(col_sab)
                deg = gv(col_deg)
                tuf = gv(col_tuf)
                if tot and tot > 0:
                    borc["stok_label"] = f"{yr_str} {latest_month_disp}"
                    borc["stok_ym"] = f"{yr_str}-{latest_month_idx + 1:02d}"
                    borc["toplam_bn"] = tot
                    if ic is not None:
                        borc["ic_borc_bn"] = ic
                    if dis is not None:
                        borc["dis_borc_bn"] = dis
                    if tl is not None:
                        borc["tl_borc_bn"] = tl
                        borc["tl_pct"] = round(tl / tot * 100.0, 1)
                    if fx is not None:
                        borc["doviz_borc_bn"] = fx
                        borc["doviz_pct"] = round(fx / tot * 100.0, 1)
                    if sab is not None:
                        borc["sabit_pct"] = round(sab / tot * 100.0, 1)
                    if deg is not None:
                        borc["degisken_pct"] = round(deg / tot * 100.0, 1)
                    if tuf is not None:
                        borc["tufe_pct"] = round(tuf / tot * 100.0, 1)
        except Exception as exc:
            print(f"  [UYARI] borc_doviz_faiz ayrıştırılamadı: {exc}")
    if wb_vade is not None:
        try:
            sh = wb_vade.sheet_by_index(0)
            for r in range(sh.nrows - 1, 2, -1):
                vals = [sh.cell_value(r, c) for c in range(min(10, sh.ncols))]
                lbl = " ".join(str(v or "").strip() for v in vals[:2]).strip()
                nums = [to_float(v) for v in vals[2:] if to_float(v) is not None]
                if len(nums) >= 3 and re.search(r"202[5-9]|203\d", lbl):
                    borc["vade_label"] = lbl
                    borc["vade_vals"] = [round(x, 2) for x in nums[:6]]
                    break
        except Exception:
            pass
    return borc or None


def build_key_ekod(e26: dict, e25: dict) -> dict[str, dict]:
    def pack(codes: list[str], extra_m: bool = False):
        y26 = sum(e26.get(k, {}).get("ytd", 0.0) for k in codes)
        l26 = sum(e26.get(k, {}).get("last", 0.0) for k in codes)
        b26 = sum(e26.get(k, {}).get("bud", 0.0) for k in codes)
        y25 = sum(e25.get(k, {}).get("ytd", 0.0) for k in codes)
        rec = {"ytd": r3(y26), "last": r3(l26), "bud": r3(b26), "prev": r3(y25)}
        if extra_m and len(codes) == 1 and "m" in e26.get(codes[0], {}):
            rec["m"] = e26[codes[0]]["m"]
        return rec

    tk_all = ["3.5.50.2", "6.5.60.2", "6.6.60.2", "6.7.60.2", "6.9.30.5"]
    yi_keys = [k for k, v in e26.items() if k.startswith("3.3.") and "YURTICI GECICI" in norm_tr(v.get("name", ""))]
    yd_keys = [k for k, v in e26.items() if k.startswith("3.3.") and "YURTDISI GECICI" in norm_tr(v.get("name", ""))]
    tarim_keys = [k for k in e26.keys() if re.match(r"^5\.4\.6\d$", k)]
    gizli_keys = [k for k, v in e26.items() if "GIZLI HIZMET" in norm_tr(v.get("name", ""))]
    belediye_keys = [k for k, v in e26.items() if k.startswith("5.2.20") or ("BELEDIYE" in norm_tr(v.get("name", "")) and "PAY" in norm_tr(v.get("name", "")))]

    dk_e = e26.get("5.2.40.3", {})
    dk_s = e26.get("5.2.40.4", {})
    dk_m = [r2(a + b) for a, b in zip(dk_e.get("m", []), dk_s.get("m", []))] if dk_e.get("m") and dk_s.get("m") else []
    sgk_h_ytd = r3(e26.get("5.2.40", {}).get("ytd", 0.0) - e26.get("5.2.40.1", {}).get("ytd", 0.0))

    return {
        "temsil": pack(["3.6"]),
        "yolluk": pack(["3.3"]),
        "kiralar": pack(["3.5.50"]),
        "tasit_kira": pack(["3.5.50.2"]),
        "tasit_kira_tum": pack(tk_all),
        "bina_kira": pack(["3.5.50.5"]),
        "servis_kira": pack(["3.5.50.12"]),
        "hava_kira": pack(["3.5.50.9"]),
        "tasit_alim": pack(["6.1.40"], extra_m=True),
        "kara_tasit": pack(["6.1.40.1"]),
        "buro_mefrusat": pack(["6.1.10.1"]),
        "menkul_mal": pack(["3.7.10"]),
        "bina_alim": pack(["6.4.30.1"]),
        "yurtici_yolluk": pack(yi_keys),
        "yurtdisi_yolluk": pack(yd_keys),
        "elektrik": pack(["3.2.30.3"]),
        "kamulastirma": pack(["6.4"]),
        "arazi_kam": pack(["6.4.10"]),
        "yol_kam": pack(["6.4.10.7"]),
        "baraj_kam": pack(["6.4.10.6"]),
        "ziraat_faiz": pack(["5.1.30.1"]),
        "halkbank_faiz": pack(["5.1.30.4"]),
        "mali_kurum_gorev": pack(["5.1.30"]),
        "tarim_destek": pack(tarim_keys),
        "tarim_bitkisel": pack(["5.4.66"]),
        "tarim_hayvancilik": pack(["5.4.61"]),
        "tarim_sigorta": pack(["5.4.62"]),
        "sgk_gorev": pack(["5.1.20"]),
        "sgk_hazine_ex_iskur": {"ytd": sgk_h_ytd, "last": r3(e26.get("5.2.40", {}).get("last", 0.0) - e26.get("5.2.40.1", {}).get("last", 0.0))},
        "sgk_toplam": {"ytd": r3(e26.get("5.1.20", {}).get("ytd", 0.0) + sgk_h_ytd)},
        "sgk_saglik_primi": pack(["5.1.20.8"]),
        "sgk_prim_tesvik": pack(["5.1.20.9"]),
        "sgk_arge_tesvik": pack(["5.1.20.10"]),
        "sgk_acik_fin": pack(["5.2.40.2"]),
        "sgk_devlet_katkisi": {"ytd": r3(dk_e.get("ytd", 0.0) + dk_s.get("ytd", 0.0)), "last": r3(dk_e.get("last", 0.0) + dk_s.get("last", 0.0)), "m": dk_m},
        "bayram_ikramiyesi": pack(["5.1.20.4"], extra_m=True),
        "bes_devlet_katkisi": pack(["5.4.80.18"]),
        "gizli_hizmet": pack(gizli_keys[:1]) if gizli_keys else {"ytd": 0.0, "last": 0.0, "bud": 0.0, "prev": 0.0},
        "ic_faiz": pack(["4.1", "4.2"]),
        "dis_faiz": pack(["4.3"]),
        "belediye_pay_kod": pack(belediye_keys[:1]) if belediye_keys else None,
    }


def main() -> int:
    if not CANLI_PATH.exists():
        print("data/canli-durum.json bulunamadı; çıkılıyor.")
        return 0
    canli = json.loads(CANLI_PATH.read_text(encoding="utf-8"))
    muh = canli.get("sources", {}).get("muhasebat_butce", {})
    files = muh.get("files") or {}
    denge_url = files.get("my_denge") or muh.get("denge_xls_url")
    if not denge_url:
        print("denge_xls_url bulunamadı; çıkılıyor.")
        return 0

    kf_files = canli.get("sources", {}).get("hmb_kamu_finansmani", {}).get("files") or {}

    url_map = {
        "my_denge": denge_url,
        "prev_my_denge": files.get("prev_my_denge"),
        "my_gelir_detay2": files.get("my_gelir_detay2"),
        "prev_my_gelir_detay2": files.get("prev_my_gelir_detay2"),
        "gb_gelir_ekod4": files.get("gb_gelir_ekod4"),
        "my_gider_ekod4": files.get("my_gider_ekod4"),
        "prev_my_gider_ekod4": files.get("prev_my_gider_ekod4"),
        "my_gider_fkod3": files.get("my_gider_fkod3"),
        "prev_my_gider_fkod3": files.get("prev_my_gider_fkod3"),
        "my_gider_program": files.get("my_gider_program"),
        "gb_kurulus": files.get("gb_kurulus"),
        "ob_kurulus": files.get("ob_kurulus"),
        "ddk_kurulus": files.get("ddk_kurulus"),
        "borc_df": kf_files.get("borc_doviz_faiz"),
        "borc_vade": kf_files.get("borc_vade"),
    }

    print(f"HMB .xls paketleri indiriliyor ({sum(1 for v in url_map.values() if v)} dosya)...")
    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = {k: ex.submit(download_wb, u) for k, u in url_map.items()}
        wbs = {k: f.result() for k, f in futs.items()}

    denge = parse_denge_book(wbs["my_denge"])
    if not denge:
        print("UYARI: Ana Bütçe Denge tablosu ayrıştırılamadı; çıkılıyor.")
        return 0

    months_n = denge["months_count"]
    prev_denge = parse_denge_book(wbs["prev_my_denge"], max_months=months_n)

    e26 = parse_ekod4(wbs["my_gider_ekod4"], months_n)
    e25 = parse_ekod4(wbs["prev_my_gider_ekod4"], months_n)
    ekod_summary = build_key_ekod(e26, e25) if e26 else {}

    f26 = parse_fkod3(wbs["my_gider_fkod3"], months_n)
    f25 = parse_fkod3(wbs["prev_my_gider_fkod3"], months_n)
    fkod_keep = ["1", "2", "3", "4", "5", "6", "6.1", "7", "7.1", "7.3", "7.4", "8", "8.4", "9", "9.1", "9.2", "9.4", "10"]
    fkod_summary = {}
    for k in fkod_keep:
        if k in f26:
            fkod_summary[k] = {
                "ytd": f26[k]["ytd"],
                "last": f26[k]["last"],
                "bud": f26[k]["bud"],
                "prev": f25.get(k, {}).get("ytd", 0.0),
            }

    prog_summary = parse_program(wbs["my_gider_program"], months_n)

    det2 = parse_gelir_sheet(wbs["my_gelir_detay2"], months_n)
    prev_det2 = parse_gelir_sheet(wbs["prev_my_gelir_detay2"], months_n)
    gb_gel = parse_gelir_sheet(wbs["gb_gelir_ekod4"], months_n)
    gelir_summary = extract_gelir_metrics(det2, gb_gel, prev_det2)

    kurumlar = {}
    kurumlar.update(parse_kurulus(wbs["gb_kurulus"], months_n, "GB"))
    kurumlar.update(parse_kurulus(wbs["ob_kurulus"], months_n, "OB"))
    kurumlar.update(parse_kurulus(wbs["ddk_kurulus"], months_n, "DDK"))

    unis = [(k, v[0], v[1]) for k, v in kurumlar.items() if v[2] == "OB" and ("UNIVERSITESI" in norm_tr(k) or "TEKNOLOJI ENSTITUSU" in norm_tr(k))]
    unis.sort(key=lambda x: -x[1])
    uni_summary = {
        "count": len(unis),
        "total_bn": r2(sum(x[1] for x in unis) / 1000.0),
        "bud_bn": r2(sum(x[2] for x in unis) / 1000.0),
        "top15": [[x[0], r2(x[1] / 1000.0), r2(x[2] / 1000.0)] for x in unis[:15]],
    }

    borc_info = parse_borc_books(wbs["borc_df"], wbs["borc_vade"])

    payload = {
        "schema_version": 2,
        "source_url": denge_url,
        "year": muh.get("year") or "2026",
        "prev_year": muh.get("prev_year") or "2025",
        "unit": "milyar TL",
        "unit_detected": denge["unit_detected"],
        "latest_month": denge["latest_month"],
        "months_count": months_n,
        "parsed_rows_count": denge["parsed_rows_count"],
        "ytd_source": denge["ytd_source"],
        "ytd": denge["ytd"],
        "bud": denge["bud"],
        "prev_ytd": prev_denge["ytd"] if prev_denge else {},
        "monthly": denge["monthly"],
        "gelir_detay": gelir_summary,
        "ekod": ekod_summary,
        "fkod": fkod_summary,
        "program": prog_summary,
        "universiteler": uni_summary,
        "kurumlar_count": len(kurumlar),
        "kurumlar": kurumlar,
        "borc": borc_info,
        "butce_kanunu": canli.get("sources", {}).get("butce_kanunu_takip") or None,
        "live_macro": {
            "fx_date": canli.get("fx", {}).get("tarih"),
            "usd_sell": canli.get("fx", {}).get("USD", {}).get("selling"),
            "eur_sell": canli.get("fx", {}).get("EUR", {}).get("selling"),
            "cpi_period": canli.get("cpi", {}).get("latest", {}).get("period"),
            "cpi_yoy": canli.get("cpi", {}).get("latest", {}).get("yoy"),
            "cpi_mom": canli.get("cpi", {}).get("latest", {}).get("mom"),
        },
    }

    existing_payload = None
    if OUT_PATH.exists():
        try:
            old = json.loads(OUT_PATH.read_text(encoding="utf-8"))
            existing_payload = {k: v for k, v in old.items() if k != "parsed_at"}
        except Exception:
            existing_payload = None

    print(
        f"✓ Ayrıştırma tamam: {payload['year']} {payload['latest_month']} ({months_n} ay) | "
        f"Gider={denge['ytd'].get('gider')} mr, Gelir={denge['ytd'].get('gelir')} mr, "
        f"Denge={denge['ytd'].get('denge')} mr | {len(kurumlar)} kurum, {len(gelir_summary)} gelir, "
        f"{len(ekod_summary)} ekod, {len(fkod_summary)} fkod, {len(prog_summary)} program."
    )

    if existing_payload == payload:
        print("HMB verilerinde değişiklik yok; data/hmb-aylik.json değiştirilmedi.")
        return 0

    out = {"parsed_at": dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z"), **payload}
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"✓ data/hmb-aylik.json güncellendi ({OUT_PATH.stat().st_size / 1024:.1f} KB).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
