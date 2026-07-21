import { isSalesInvoiceFile } from "../domain/sales-invoices/parse";
import { isFinancialLedgerFile } from "../domain/financial-ledger/parse";

export type DetectedFileKind = "sales_invoices" | "financial_ledger" | "unknown";

/** نوع فایل اکسل آپلودشده را از روی محتوا تشخیص می‌دهد (نه نام فایل). */
export function detectFileKind(rows: unknown[][]): DetectedFileKind {
  if (isSalesInvoiceFile(rows)) return "sales_invoices";
  if (isFinancialLedgerFile(rows)) return "financial_ledger";
  return "unknown";
}
