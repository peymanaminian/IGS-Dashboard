import { Department } from "@/generated/prisma/enums";
import { departmentOfCaseCode } from "../section-mapping";
import { cleanCustomerName } from "../persian-text";

export type RevenueInvoiceInput = {
  invoiceNo: string;
  customerRaw: string;
  caseCode: string | null;
  dateJalali: string | null;
  isCancelled: boolean;
  invoiceAfterDiscount: number;
};

export const JALALI_MONTH_NAMES_FA = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

function parseJalaliYearMonth(dateJalali: string | null): { year: number; month: number } | null {
  if (!dateJalali) return null;
  const parts = dateJalali.trim().split("/");
  if (parts.length !== 3) return null;
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) return null;
  return { year, month };
}

export type MonthlyRevenuePoint = {
  year: number;
  month: number;
  monthLabel: string;
  total: number;
  nInvoices: number;
  changeAmount: number | null;
  changePct: number | null;
};

export type YearRevenue = {
  total: number;
  nInvoices: number;
  changeAmount: number | null;
  changePct: number | null;
  months: MonthlyRevenuePoint[];
};

export type RevenueAnalysis = {
  overall: { total: number; nInvoices: number };
  availableYears: number[];
  byYear: Record<number, YearRevenue>;
};

/**
 * تحلیل روند ماهانه‌ی درآمد از روی ردیف‌های «گزارش کلی موزاییکی مشتری» (Invc_621).
 * معیار درآمد: مبلغ صورتحساب پس از تخفیف (invoiceAfterDiscount). صورتحساب‌های کنسل‌شده
 * حذف می‌شوند. تغییرات ماهانه (changeAmount/changePct) نسبت به ماه تقویمی قبلی محاسبه
 * می‌شود — یعنی فروردین هر سال نسبت به اسفند سال قبل هم مقایسه می‌شود، نه فقط داخل سال.
 */
export function analyzeRevenue(invoices: RevenueInvoiceInput[]): RevenueAnalysis {
  const active = invoices.filter((inv) => !inv.isCancelled);

  const byYearMonth = new Map<string, { year: number; month: number; total: number; nInvoices: number }>();
  for (const inv of active) {
    const ym = parseJalaliYearMonth(inv.dateJalali);
    if (!ym) continue;
    const key = `${ym.year}-${ym.month}`;
    const existing = byYearMonth.get(key);
    if (existing) {
      existing.total += inv.invoiceAfterDiscount;
      existing.nInvoices += 1;
    } else {
      byYearMonth.set(key, { year: ym.year, month: ym.month, total: inv.invoiceAfterDiscount, nInvoices: 1 });
    }
  }

  const sorted = [...byYearMonth.values()].sort((a, b) => a.year - b.year || a.month - b.month);

  const chronological: MonthlyRevenuePoint[] = sorted.map((entry, idx) => {
    const prev = idx > 0 ? sorted[idx - 1] : null;
    const changeAmount = prev ? entry.total - prev.total : null;
    const changePct = prev && prev.total !== 0 && changeAmount !== null ? (changeAmount / prev.total) * 100 : null;
    return {
      year: entry.year,
      month: entry.month,
      monthLabel: JALALI_MONTH_NAMES_FA[entry.month - 1],
      total: entry.total,
      nInvoices: entry.nInvoices,
      changeAmount,
      changePct,
    };
  });

  const byYear: Record<number, YearRevenue> = {};
  for (const point of chronological) {
    if (!byYear[point.year]) {
      byYear[point.year] = { total: 0, nInvoices: 0, changeAmount: null, changePct: null, months: [] };
    }
    byYear[point.year].total += point.total;
    byYear[point.year].nInvoices += point.nInvoices;
    byYear[point.year].months.push(point);
  }

  const availableYears = Object.keys(byYear)
    .map(Number)
    .sort((a, b) => b - a);

  for (const year of availableYears) {
    const prevYear = byYear[year - 1];
    if (prevYear) {
      const changeAmount = byYear[year].total - prevYear.total;
      byYear[year].changeAmount = changeAmount;
      byYear[year].changePct = prevYear.total !== 0 ? (changeAmount / prevYear.total) * 100 : null;
    }
  }

  return {
    overall: {
      total: active.reduce((s, i) => s + i.invoiceAfterDiscount, 0),
      nInvoices: active.length,
    },
    availableYears,
    byYear,
  };
}

export type RevenueBreakdown = {
  departmentResults: { department: Department; total: number; nInvoices: number; pctOfTotal: number }[];
  topCustomers: { customer: string; total: number; nInvoices: number; pctOfTotal: number }[];
};

/** تفکیک درآمد به دپارتمان و مشتریان برتر، محدود به یک سال جلالی مشخص. */
export function revenueBreakdownForYear(invoices: RevenueInvoiceInput[], year: number): RevenueBreakdown {
  const rows = invoices.filter((inv) => !inv.isCancelled && parseJalaliYearMonth(inv.dateJalali)?.year === year);
  const total = rows.reduce((s, r) => s + r.invoiceAfterDiscount, 0);

  const byDept = new Map<Department, { total: number; nInvoices: number }>();
  for (const r of rows) {
    const dept = r.caseCode ? departmentOfCaseCode(r.caseCode) : null;
    if (!dept) continue;
    const existing = byDept.get(dept) ?? { total: 0, nInvoices: 0 };
    existing.total += r.invoiceAfterDiscount;
    existing.nInvoices += 1;
    byDept.set(dept, existing);
  }
  const departmentResults = [...byDept.entries()]
    .map(([department, v]) => ({
      department,
      total: v.total,
      nInvoices: v.nInvoices,
      pctOfTotal: total ? (v.total / total) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total);

  const byCustomer = new Map<string, { total: number; nInvoices: number }>();
  for (const r of rows) {
    const customer = cleanCustomerName(r.customerRaw);
    const existing = byCustomer.get(customer) ?? { total: 0, nInvoices: 0 };
    existing.total += r.invoiceAfterDiscount;
    existing.nInvoices += 1;
    byCustomer.set(customer, existing);
  }
  const topCustomers = [...byCustomer.entries()]
    .map(([customer, v]) => ({
      customer,
      total: v.total,
      nInvoices: v.nInvoices,
      pctOfTotal: total ? (v.total / total) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 15);

  return { departmentResults, topCustomers };
}
