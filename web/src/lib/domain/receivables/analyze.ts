import { Department } from "@/generated/prisma/enums";
import { departmentOfCaseCode } from "../section-mapping";
import { cleanCustomerName } from "../persian-text";
import { daysBetween, parseJalaliStr } from "../jalali";
import { matchCustomerNames } from "../customer-matching";
import { LEDGER_ACCOUNT_GROUPS } from "./ledger-accounts";

export type SalesInvoiceInput = {
  invoiceNo: string;
  customerRaw: string;
  caseCode: string | null;
  dateJalali: string | null;
  isCancelled: boolean;
  netReceivable: number;
  insuranceDeduction: number;
  retentionDeduction: number;
  advanceDeduction: number;
  otherDeduction: number;
};

export type LedgerEntryInput = {
  accountCode: string;
  debit: number;
  credit: number;
  customerRaw: string | null;
};

const AGING_BUCKETS: Array<[string, number, number]> = [
  ["0-30", 0, 30],
  ["31-60", 31, 60],
  ["61-90", 61, 90],
  ["91-180", 91, 180],
  ["181-365", 181, 365],
  ["365+", 366, Infinity],
];

export const AGING_BUCKET_ORDER = AGING_BUCKETS.map((b) => b[0]);

function bucketFor(days: number): string {
  for (const [label, lo, hi] of AGING_BUCKETS) if (days >= lo && days <= hi) return label;
  return "365+";
}

type CaseResult = {
  caseCode: string;
  department: Department | null;
  customer: string;
  net: number;
  kosorat: { insurance: number; retention: number; other: number; total: number };
  nInvoices: number;
  oldestInvoiceDate: string | null;
  newestInvoiceDate: string | null;
  ageDays: number | null;
  agingBucket: string;
  riskScore: number;
};

type CustomerResult = {
  customer: string;
  net: number;
  kosoratTotal: number;
  nCases: number;
  departments: Department[];
  pctOfTotal: number;
};

type DepartmentResult = {
  department: Department;
  net: number;
  kosoratTotal: number;
  nCases: number;
  nCustomers: number;
  aging: Record<string, number>;
};

export type ReceivablesAnalysis = {
  overall: {
    totalNet: number;
    totalKosorat: number;
    nCustomers: number;
    nCases: number;
    nInvoices: number;
    reportDateJalali: string | null;
  };
  departmentResults: DepartmentResult[];
  customerResults: CustomerResult[];
  caseResults: CaseResult[];
  topCasesByAmount: CaseResult[];
  topCasesByAge: CaseResult[];
  topRiskCases: CaseResult[];
};

/**
 * تحلیل مطالبات از روی ردیف‌های «گزارش کلی موزاییکی مشتری» (Invc_621).
 * برخلاف گزارش قدیمی‌تر «ریز صورتحساب‌ها به تفکیک کیس»، این فایل خودش تاریخ چاپ گزارش
 * ندارد؛ بنابراین جدیدترین تاریخ صورتحساب موجود در دیتا به‌عنوان تاریخ مبنای محاسبه‌ی
 * عمر مطالبات در نظر گرفته می‌شود.
 */
export function analyzeReceivables(invoices: SalesInvoiceInput[]): ReceivablesAnalysis {
  const active = invoices.filter((inv) => !inv.isCancelled && inv.caseCode);

  let reportDateJalali: string | null = null;
  let reportDate: Date | null = null;
  for (const inv of active) {
    const d = parseJalaliStr(inv.dateJalali);
    if (d && (!reportDate || d.getTime() > reportDate.getTime())) {
      reportDate = d;
      reportDateJalali = inv.dateJalali;
    }
  }

  const byCase = new Map<string, SalesInvoiceInput[]>();
  for (const inv of active) {
    const key = inv.caseCode as string;
    if (!byCase.has(key)) byCase.set(key, []);
    byCase.get(key)!.push(inv);
  }

  const caseResults: CaseResult[] = [];
  for (const [caseCode, caseInvoices] of byCase) {
    const customer = cleanCustomerName(caseInvoices[0].customerRaw);
    const net = caseInvoices.reduce((s, i) => s + i.netReceivable, 0);
    const insurance = caseInvoices.reduce((s, i) => s + i.insuranceDeduction, 0);
    const retention = caseInvoices.reduce((s, i) => s + i.retentionDeduction, 0);
    const other = caseInvoices.reduce((s, i) => s + i.otherDeduction, 0);

    const invDates = caseInvoices.map((i) => parseJalaliStr(i.dateJalali)).filter((d): d is Date => !!d);
    const oldest = invDates.length ? new Date(Math.min(...invDates.map((d) => d.getTime()))) : null;
    const newest = invDates.length ? new Date(Math.max(...invDates.map((d) => d.getTime()))) : null;
    const ageDays = oldest && reportDate ? daysBetween(reportDate, oldest) : null;

    caseResults.push({
      caseCode,
      department: departmentOfCaseCode(caseCode),
      customer,
      net,
      kosorat: { insurance, retention, other, total: insurance + retention + other },
      nInvoices: caseInvoices.length,
      oldestInvoiceDate: oldest ? oldest.toISOString().slice(0, 10) : null,
      newestInvoiceDate: newest ? newest.toISOString().slice(0, 10) : null,
      ageDays,
      agingBucket: ageDays !== null ? bucketFor(ageDays) : "NA",
      riskScore: net * (ageDays ?? 0),
    });
  }

  // customer rollup
  const byCustomer = new Map<string, CaseResult[]>();
  for (const c of caseResults) {
    if (!byCustomer.has(c.customer)) byCustomer.set(c.customer, []);
    byCustomer.get(c.customer)!.push(c);
  }
  const totalNet = caseResults.reduce((s, c) => s + c.net, 0);
  const customerResults: CustomerResult[] = [...byCustomer.entries()]
    .map(([customer, cases]) => {
      const net = cases.reduce((s, c) => s + c.net, 0);
      return {
        customer,
        net,
        kosoratTotal: cases.reduce((s, c) => s + c.kosorat.total, 0),
        nCases: cases.length,
        departments: [...new Set(cases.map((c) => c.department).filter((d): d is Department => !!d))],
        pctOfTotal: totalNet ? (net / totalNet) * 100 : 0,
      };
    })
    .sort((a, b) => b.net - a.net);

  // department rollup
  const byDept = new Map<Department, CaseResult[]>();
  for (const c of caseResults) {
    if (!c.department) continue;
    if (!byDept.has(c.department)) byDept.set(c.department, []);
    byDept.get(c.department)!.push(c);
  }
  const departmentResults: DepartmentResult[] = [...byDept.entries()].map(([department, cases]) => {
    const aging: Record<string, number> = {};
    cases.forEach((c) => {
      aging[c.agingBucket] = (aging[c.agingBucket] || 0) + c.net;
    });
    return {
      department,
      net: cases.reduce((s, c) => s + c.net, 0),
      kosoratTotal: cases.reduce((s, c) => s + c.kosorat.total, 0),
      nCases: cases.length,
      nCustomers: new Set(cases.map((c) => c.customer)).size,
      aging,
    };
  });

  const topCasesByAmount = [...caseResults].sort((a, b) => b.net - a.net).slice(0, 20);
  const topCasesByAge = caseResults
    .filter((c) => c.ageDays !== null)
    .sort((a, b) => (b.ageDays ?? 0) - (a.ageDays ?? 0))
    .slice(0, 20);
  const topRiskCases = [...caseResults].sort((a, b) => b.riskScore - a.riskScore).slice(0, 20);

  return {
    overall: {
      totalNet,
      totalKosorat: caseResults.reduce((s, c) => s + c.kosorat.total, 0),
      nCustomers: customerResults.length,
      nCases: caseResults.length,
      nInvoices: active.length,
      reportDateJalali,
    },
    departmentResults,
    customerResults,
    caseResults,
    topCasesByAmount,
    topCasesByAge,
    topRiskCases,
  };
}

export type FinancialReconciliation = {
  operational: { customer: string; net: number }[];
  financial: { customer: string; net: number }[];
  matched: { customer: string; operationalNet: number; financialNet: number; diff: number }[];
  onlyInOperational: string[];
  onlyInFinancial: string[];
};

/** مقایسه‌ی مطالبات خالص عملیاتی با دفتر معین مالی (حساب‌های ۱۲۱)، بر مبنای تطبیق نام مشتری. */
export function reconcileWithFinancialLedger(
  operationalCustomers: { customer: string; net: number }[],
  ledgerEntries: LedgerEntryInput[],
): FinancialReconciliation {
  const byCustomer = new Map<string, number>();
  for (const entry of ledgerEntries) {
    const group = LEDGER_ACCOUNT_GROUPS[entry.accountCode];
    if (!group || group.group !== "net" || !entry.customerRaw) continue;
    const customer = cleanCustomerName(entry.customerRaw);
    // برای حساب‌های دریافتنی (دارایی)، بدهکار = افزایش مطالبات، بستانکار = دریافت/تسویه —
    // پس مانده‌ی خالص مطالبات = بدهکار − بستانکار (نه برعکس).
    byCustomer.set(customer, (byCustomer.get(customer) || 0) + (entry.debit - entry.credit));
  }
  const financial = [...byCustomer.entries()].map(([customer, net]) => ({ customer, net }));

  const { mapAtoB, unmatchedA, unmatchedB } = matchCustomerNames(
    operationalCustomers.map((c) => c.customer),
    financial.map((c) => c.customer),
  );

  const financialByName = new Map(financial.map((f) => [f.customer, f.net]));
  const matched = operationalCustomers
    .filter((c) => mapAtoB[c.customer])
    .map((c) => {
      const financialNet = financialByName.get(mapAtoB[c.customer]) ?? 0;
      return { customer: c.customer, operationalNet: c.net, financialNet, diff: c.net - financialNet };
    });

  return {
    operational: operationalCustomers,
    financial,
    matched,
    onlyInOperational: unmatchedA,
    onlyInFinancial: unmatchedB,
  };
}
