import { cleanCustomerName } from "../persian-text";

export type ParsedLedgerEntry = {
  accountCode: string;
  debit: number;
  credit: number;
  dateJalali: string | null;
  docNumber: string | null;
  journalNote: string | null;
  customerRaw: string | null;
};

function num(x: unknown): number {
  if (x === null || x === undefined) return 0;
  if (typeof x === "number") return x;
  const s = String(x).trim();
  if (s === "--" || s === "" || s === "-") return 0;
  const cleaned = s.replace(/,/g, "");
  const f = parseFloat(cleaned);
  return isNaN(f) ? 0 : f;
}

function trimAll(row: unknown[] | undefined): (string | number | null)[] {
  return (row || []).map((v) => (v === null || v === undefined ? null : typeof v === "string" ? v.trim() : (v as number)));
}

function buildColIndex(headerRow: unknown[]): Record<string, number> {
  const idx: Record<string, number> = {};
  trimAll(headerRow).forEach((h, i) => {
    if (h) idx[String(h)] = i;
  });
  return idx;
}

// ===== فرمت «ACCCODE» (خروجی انگلیسی‌ستون سیستم مالی، مثل فایل دفتر ۶۰۱) =====

function findAccCodeHeaderRow(rows: unknown[][]): number {
  for (let i = 0; i < Math.min(rows.length, 5); i++) {
    const vals = trimAll(rows[i]);
    if (vals.includes("ACCCODE")) return i;
  }
  return -1;
}

function parseAccCodeLedger(rows: unknown[][]): ParsedLedgerEntry[] {
  const hIdx = findAccCodeHeaderRow(rows);
  if (hIdx === -1) return [];
  const col = buildColIndex(rows[hIdx]);
  const need = ["ACCCODE", "FL_DATE", "BEDF", "BESF", "شرح مولفه [اشخاص حقيقي و حقوقي]"];
  for (const n of need) if (!(n in col)) return [];

  const out: ParsedLedgerEntry[] = [];
  for (let i = hIdx + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r) continue;
    const acct = r[col["ACCCODE"]];
    if (acct === null || acct === undefined || String(acct).trim() === "") continue;
    const customerRaw = cleanCustomerName(String(r[col["شرح مولفه [اشخاص حقيقي و حقوقي]"]] ?? ""));
    out.push({
      accountCode: String(acct).trim(),
      debit: num(r[col["BEDF"]]),
      credit: num(r[col["BESF"]]),
      dateJalali: r[col["FL_DATE"]] ? String(r[col["FL_DATE"]]).trim() : null,
      docNumber: "SNDNO" in col && r[col["SNDNO"]] != null ? String(r[col["SNDNO"]]).trim() : null,
      journalNote: "DAILYNOTE" in col && r[col["DAILYNOTE"]] ? String(r[col["DAILYNOTE"]]).trim() : null,
      customerRaw: customerRaw || null,
    });
  }
  return out;
}

// ===== فرمت «سند - شناسه / حساب در آرتیکل» (خروجی فارسی‌ستون سیستم مالی، مثل فایل دفتر ۱۲۱) =====

/**
 * ستون کد ترکیبی چند بخش دارد (مثلاً کد مرکز هزینه + کد مشتری) که با خط‌تیره‌ی
 * فاصله‌دار جدا شده‌اند. کد مشتری همیشه با «22» شروع می‌شود؛ آن بخش را پیدا و
 * شرح متناظرش را برمی‌گردانیم.
 */
function extractCustomerFromDetail(codeStr: unknown, descStr: unknown): string | null {
  if (codeStr === null || codeStr === undefined) return null;
  const SEP = /\s+-\s+/;
  const codeParts = String(codeStr).split(SEP).map((s) => s.trim());
  const descParts = String(descStr || "").split(SEP).map((s) => s.trim());
  for (let i = 0; i < codeParts.length; i++) {
    if (/^22\d{4,}/.test(codeParts[i])) {
      return descParts[i] || null;
    }
  }
  if (codeParts.length === 1 && codeParts[0]) return descParts[0] || null;
  return null;
}

function isPersianLedgerFormat(rows: unknown[][]): boolean {
  const sample = rows
    .slice(0, 5)
    .map((r) => (r || []).join(" "))
    .join(" ");
  return sample.includes("سند - شناسه") || sample.includes("حساب در آرتيكل");
}

function isHeaderOrEmptyLedgerRow(row: unknown[] | undefined): boolean {
  const acct = row?.[7];
  return acct === null || acct === undefined || String(acct).trim() === "" || String(acct).includes("حساب در آرتيكل");
}

function parsePersianLedger(rows: unknown[][]): ParsedLedgerEntry[] {
  const out: ParsedLedgerEntry[] = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (isHeaderOrEmptyLedgerRow(row)) continue;
    const acctCode = String(row[7]).trim();
    const customerRaw = extractCustomerFromDetail(row[12], row[13]);
    out.push({
      accountCode: acctCode,
      debit: num(row[10]),
      credit: num(row[11]),
      dateJalali: row[4] !== null && row[4] !== undefined ? String(row[4]).trim() : null,
      docNumber: row[3] !== null && row[3] !== undefined ? String(row[3]).trim() : null,
      journalNote: row[9] !== null && row[9] !== undefined ? String(row[9]).trim() : null,
      customerRaw: customerRaw ? cleanCustomerName(customerRaw) : null,
    });
  }
  return out;
}

/** آیا این فایل یک دفتر معین مالی است (هرکدام از دو فرمت پشتیبانی‌شده)؟ */
export function isFinancialLedgerFile(rows: unknown[][]): boolean {
  return findAccCodeHeaderRow(rows) !== -1 || isPersianLedgerFormat(rows);
}

/** دفتر معین مالی را (هرکدام از دو فرمت) پارس می‌کند و به شکل یکسان برمی‌گرداند. */
export function parseFinancialLedgerRows(rows: unknown[][]): ParsedLedgerEntry[] {
  if (isPersianLedgerFormat(rows)) return parsePersianLedger(rows);
  return parseAccCodeLedger(rows);
}
