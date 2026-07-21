/**
 * پارسر «گزارش کلی موزاییکی مشتری» (Invc_621KoliMoshtryExcel) — یک ردیف به‌ازای هر
 * صورتحساب، بدون گروه‌بندی کیس و بدون ردیف جمع. برخلاف گزارش قدیمی‌تر «ریز صورتحساب‌ها
 * به تفکیک کیس»، این فایل صورتحساب‌های با مانده صفر (تسویه‌شده) را هم شامل می‌شود، پس
 * منبع کامل‌تری برای هر دو دامنه‌ی درآمد و مطالبات است.
 *
 * چیدمان ستون‌ها (هدر ردیف ۲؛ دیتا از ردیف ۳؛ اندیس‌های زیر صفر‌پایه‌اند):
 * 0 خالص قابل دریافت ریالی | 2 سایر کسورات | 4 بیمه | 6 پیش‌دریافت | 8 حسن‌انجام‌کار
 * 10 جمع دریافتی | 12 مبلغ کل ریالی | 14 مالیات | 16 مبلغ صورتحساب پس از تخفیف | 19 ارز
 * 21 شرح مرکز هزینه | 22 کد مرکز هزینه | 23 موضوع | 24 شماره کیس | 25 نام مشتری
 * 26 تاریخ کنسل | 27 وضعیت کنسل | 31 تاریخ | 32 شماره صورتحساب
 */

export type ParsedSalesInvoiceRow = {
  invoiceNo: string;
  customerRaw: string;
  caseCode: string | null;
  costCenterCode: string | null;
  costCenterDesc: string | null;
  subject: string | null;
  dateJalali: string | null;
  cancelDateJalali: string | null;
  isCancelled: boolean;
  totalAmount: number;
  invoiceAfterDiscount: number;
  tax: number;
  netReceivable: number;
  totalReceived: number;
  insuranceDeduction: number;
  retentionDeduction: number;
  advanceDeduction: number;
  otherDeduction: number;
  currency: string | null;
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

function str(x: unknown): string | null {
  return x !== null && x !== undefined && String(x).trim() !== "" ? String(x).trim() : null;
}

/** آیا این فایل، «گزارش کلی موزاییکی مشتری» است؟ تشخیص از روی هدر ثابت ردیف ۲. */
export function isSalesInvoiceFile(rows: unknown[][]): boolean {
  const headerRow = rows[1];
  if (!headerRow) return false;
  return String(headerRow[0] ?? "").trim() === "خالص قابل دریافت ریالی";
}

export function parseSalesInvoiceRows(rows: unknown[][]): ParsedSalesInvoiceRow[] {
  const out: ParsedSalesInvoiceRow[] = [];
  for (let i = 2; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.every((v) => v === null || v === undefined || v === "")) continue;

    const invoiceNo = str(r[32]);
    const customerRaw = str(r[25]);
    if (!invoiceNo || !customerRaw) continue;

    out.push({
      invoiceNo,
      customerRaw,
      caseCode: str(r[24]),
      costCenterDesc: str(r[21]),
      costCenterCode: str(r[22]),
      subject: str(r[23]) ?? "",
      dateJalali: str(r[31]),
      cancelDateJalali: str(r[26]),
      isCancelled: !!str(r[27]),
      totalAmount: num(r[12]),
      invoiceAfterDiscount: num(r[16]),
      tax: num(r[14]),
      netReceivable: num(r[0]),
      totalReceived: num(r[10]),
      insuranceDeduction: num(r[4]),
      retentionDeduction: num(r[8]),
      advanceDeduction: num(r[6]),
      otherDeduction: num(r[2]),
      currency: str(r[19]),
    });
  }
  return out;
}
