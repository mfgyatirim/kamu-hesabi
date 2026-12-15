#!/usr/bin/env python3
"""
HMB Muhasebat Merkezi Yönetim Bütçe Denge Tablosu (.xls) otomatik ayrıştırıcısı.
data/canli-durum.json içindeki denge_xls_url adresini indirir, BİN TL / MİLYON TL
birimini tespit edip MİLYAR TL birimine ölçekler ve yalnızca veri veya source_url
değiştiğinde data/hmb-aylik.json yazar.
"""

from __future__ import annotations

import datetime as dt
import json
import re
import sys
import urllib.request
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
UA = "Mozilla/5.0 (compatible; KamuHesabiBot/1.0; +https://mfgyatirim.github.io/kamu-hesabi/)"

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


def norm_tr(s: object) -> str:
    txt = str(s or "").strip()
    trans = str.maketrans({
        "İ": "I", "I": "I", "ı": "I", "i": "I",
        "Ş": "S", "ş": "S",
        "Ğ": "G", "ğ": "G",
        "Ü": "U", "ü": "U",
        "Ö": "O", "ö": "O",
        "Ç": "C", "ç": "C",
    })
    txt = txt.translate(trans).upper()
    txt = re.sub(r"\s+", " ", txt)
    return txt.strip()


def clean_label(s: object) -> str:
    n = norm_tr(s)
    n = re.sub(r"^(?:[IVX]+|[A-Z]|\d+)\s*[\.\)\-]\s*", "", n)
    n = re.sub(r"\s+", " ", n).strip()
    return n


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
        total_candidates = []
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
            if not matched_month and (
                any(k in n for k in ["TOPLAM", "KUMULATIF", "OCAK-KASIM", "OCAK - KASIM", "OCAK-ARALIK", "GERCEKLESME TOPLAMI"])
                and "ODENEK" not in n
                and "HEDEF" not in n
                and "ONCEKI" not in n
                and "TAHMIN" not in n
                and "ORAN" not in n
                and "%" not in n
            ):
                total_candidates.append(c)
        if len(month_cols) >= 3:
            if best is None or len(month_cols) > len(best[1]):
                best = (r, month_cols, total_candidates)
    return best


def match_metric(label: str) -> str | None:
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
    if cl.startswith("CARI TRANSFERLER") or cl == "CARI TRANSFERLER":
        return "cari_transfer"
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
    if "FAIZ DISI" in cl and ("DENGE" in cl or "FAZLA" in cl or "ACIK" in cl):
        return "faiz_disi_denge"
    if "BUTCE DENGESI" in cl and "FAIZ DISI" not in cl and "HEDEF" not in cl and "ORAN" not in cl:
        return "denge"
    return None


def main() -> int:
    if not CANLI_PATH.exists():
        print("data/canli-durum.json bulunamadı; çıkılıyor.")
        return 0
    canli = json.loads(CANLI_PATH.read_text(encoding="utf-8"))
    muh = canli.get("sources", {}).get("muhasebat_butce", {})
    url = muh.get("denge_xls_url")
    if not url:
        for item in muh.get("links", []):
            href = item.get("href", "")
            if ".xls" in href.lower() and "Denge-Tablosu" in href and "Onceki-Yilla" not in href:
                url = href
                break
    if not url:
        print("denge_xls_url bulunamadı; çıkılıyor.")
        return 0

    print(f"HMB .xls indiriliyor: {url}")
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=25) as resp:
            raw_bytes = resp.read()
    except Exception as exc:
        print(f"HMB .xls indirme uyarısı (atlanıyor): {exc}")
        return 0

    try:
        wb = xlrd.open_workbook(file_contents=raw_bytes)
    except Exception as exc:
        print(f"UYARI: HMB .xls dosyası açılamadı (geçici HTML/WAF yanıtı olabilir, atlanıyor): {exc}")
        return 0

    try:
        target = None
        for idx in range(wb.nsheets):
            sh = wb.sheet_by_index(idx)
            hdr = find_header_row(sh)
            if hdr:
                target = (sh, hdr)
                break

        if not target:
            print("Uygun ay başlık satırı bulunamadı.")
            return 0

        sheet, (hdr_row, month_cols, total_candidates) = target
        divisor, unit_raw = detect_unit_divisor(sheet)
        hdr_cols = [(c, str(sheet.cell_value(hdr_row, c) or "").strip()) for c in range(sheet.ncols)]
        print(f"Sayfa='{sheet.name}', Birim='{unit_raw}' (divisor={divisor}), BaslikSatiri={hdr_row}, Sutunlar={hdr_cols}")

        rows_data: dict[str, tuple[int, str]] = {}
        for r in range(hdr_row + 1, sheet.nrows):
            lbl_parts = []
            for c in range(min(3, min(month_cols.values()))):
                v = str(sheet.cell_value(r, c) or "").strip()
                if v:
                    lbl_parts.append(v)
            lbl = " ".join(lbl_parts).strip()
            if not lbl:
                continue
            metric = match_metric(lbl)
            if metric and metric not in rows_data:
                rows_data[metric] = (r, lbl)

        print("Eşleşen satırlar:", {k: f"r{v[0]}:{v[1]}" for k, v in rows_data.items()})
        if "gider" not in rows_data or "gelir" not in rows_data:
            print("UYARI: Temel satırlar eksik; atlanıyor.")
            return 0

        monthly: dict[str, dict[str, float]] = {}
        active_months: list[str] = []
        for mn in NORM_MONTH_NAMES:
            if mn not in month_cols:
                continue
            col = month_cols[mn]
            gider_v = to_float(sheet.cell_value(rows_data["gider"][0], col))
            gelir_v = to_float(sheet.cell_value(rows_data["gelir"][0], col))
            if gider_v is None or gelir_v is None or (abs(gider_v) < 1e-9 and abs(gelir_v) < 1e-9):
                continue
            disp = NORM_TO_DISP[mn]
            active_months.append(disp)
            m_obj: dict[str, float] = {}
            for metric, (r_idx, _) in rows_data.items():
                raw_v = to_float(sheet.cell_value(r_idx, col))
                if raw_v is not None:
                    m_obj[metric] = round(raw_v / divisor, 2)
            monthly[disp] = m_obj

        if not active_months:
            print("Aktif aylık gerçekleşme sütunu bulunamadı.")
            return 0

        latest_month = active_months[-1]
        sum_gider = sum(monthly[m].get("gider", 0.0) for m in active_months)
        valid_total_col = None
        for tc in reversed(total_candidates):
            tot_g = to_float(sheet.cell_value(rows_data["gider"][0], tc))
            if tot_g is not None:
                tot_g_mr = tot_g / divisor
                if sum_gider > 0 and abs(tot_g_mr - sum_gider) / sum_gider < 0.05:
                    valid_total_col = tc
                    break

        ytd: dict[str, float] = {}
        for metric, (r_idx, _) in rows_data.items():
            if valid_total_col is not None:
                tot_raw = to_float(sheet.cell_value(r_idx, valid_total_col))
                if tot_raw is not None:
                    ytd[metric] = round(tot_raw / divisor, 2)
                    continue
            vals = [monthly[m][metric] for m in active_months if metric in monthly[m]]
            if vals:
                ytd[metric] = round(sum(vals), 2)

        print(f"ToplamSutunuSecildi={valid_total_col} (adaylar={total_candidates})")
        print(f"Son ay: {latest_month} ({len(active_months)} ay) -> {monthly[latest_month]}")
        print(f"Kümülatif YTD -> {ytd}")

        payload = {
            "source_url": url,
            "year": muh.get("year") or "2026",
            "unit": "milyar TL",
            "unit_detected": unit_raw,
            "latest_month": latest_month,
            "months_count": len(active_months),
            "parsed_rows_count": len(rows_data),
            "ytd_source": f"col_{valid_total_col}" if valid_total_col is not None else "sum_monthly",
            "ytd": ytd,
            "monthly": monthly,
        }

        existing_payload = None
        if OUT_PATH.exists():
            try:
                old = json.loads(OUT_PATH.read_text(encoding="utf-8"))
                existing_payload = {k: v for k, v in old.items() if k != "parsed_at"}
            except Exception:
                existing_payload = None

        if existing_payload == payload:
            print("HMB aylık verilerinde değişiklik yok; data/hmb-aylik.json değiştirilmedi.")
            return 0

        out = {"parsed_at": dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z"), **payload}
        OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
        OUT_PATH.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("data/hmb-aylik.json güncellendi.")
        return 0
    except Exception as exc:
        print(f"UYARI: HMB .xls ayrıştırma hatası (atlanıyor): {exc}")
        return 0


if __name__ == "__main__":
    sys.exit(main())
