import { requireSession } from "@/lib/authz";
import { prisma } from "@/lib/prisma";
import { Role, UploadStatus } from "@/generated/prisma/enums";
import { departmentOfCaseCode, DEPARTMENT_LABELS_FA } from "@/lib/domain/section-mapping";
import { analyzeReceivables, reconcileWithFinancialLedger, AGING_BUCKET_ORDER } from "@/lib/domain/receivables/analyze";
import { formatRial, formatPercent } from "@/lib/domain/format";
import { toFarsiDigits } from "@/lib/domain/jalali";
import { UploadForm } from "./UploadForm";

async function findLatestUpload(fileType: "sales_invoices" | "financial_ledger") {
  return prisma.upload.findFirst({
    where: { domain: "RECEIVABLES", fileType, status: UploadStatus.SUCCEEDED },
    orderBy: { createdAt: "desc" },
  });
}

async function getLatestSalesInvoiceRows() {
  const upload = await findLatestUpload("sales_invoices");
  if (!upload) return { upload: null, rows: [] };
  const rows = await prisma.salesInvoiceRow.findMany({ where: { uploadId: upload.id } });
  return { upload, rows };
}

async function getLatestFinancialLedgerRows() {
  const upload = await findLatestUpload("financial_ledger");
  if (!upload) return { upload: null, rows: [] };
  const rows = await prisma.financialLedgerEntry.findMany({ where: { uploadId: upload.id } });
  return { upload, rows };
}

export default async function ReceivablesPage() {
  const session = await requireSession();
  const isAdmin = session.user.role === Role.ADMIN;

  const [{ rows: salesRows }, { rows: ledgerRows }, recentUploads] =
    await Promise.all([
      getLatestSalesInvoiceRows(),
      getLatestFinancialLedgerRows(),
      prisma.upload.findMany({
        where: { domain: "RECEIVABLES" },
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { uploadedBy: { select: { fullName: true } } },
      }),
    ]);

  const scopedSalesRows = isAdmin
    ? salesRows
    : salesRows.filter((r) => r.caseCode && departmentOfCaseCode(r.caseCode) === session.user.department);

  const invoiceInputs = scopedSalesRows.map((r) => ({
    invoiceNo: r.invoiceNo,
    customerRaw: r.customerRaw,
    caseCode: r.caseCode,
    dateJalali: r.dateJalali,
    isCancelled: r.isCancelled,
    netReceivable: r.netReceivable.toNumber(),
    insuranceDeduction: r.insuranceDeduction.toNumber(),
    retentionDeduction: r.retentionDeduction.toNumber(),
    advanceDeduction: r.advanceDeduction.toNumber(),
    otherDeduction: r.otherDeduction.toNumber(),
  }));

  const analysis = invoiceInputs.length ? analyzeReceivables(invoiceInputs) : null;

  const reconciliation =
    isAdmin && analysis && ledgerRows.length
      ? reconcileWithFinancialLedger(
          analysis.customerResults.map((c) => ({ customer: c.customer, net: c.net })),
          ledgerRows.map((r) => ({
            accountCode: r.accountCode,
            debit: r.debit.toNumber(),
            credit: r.credit.toNumber(),
            customerRaw: r.customerRaw,
          })),
        )
      : null;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--navy)]">گزارش جامع مطالبات</h1>
        <p className="mt-1 text-[var(--ink-soft)]">
          {isAdmin ? "مطالبات خالص همه‌ی دپارتمان‌ها" : "مطالبات خالص دپارتمان شما"}
          {analysis?.overall.reportDateJalali
            ? ` — تا تاریخ ${toFarsiDigits(analysis.overall.reportDateJalali)}`
            : ""}
        </p>
      </div>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <UploadForm
          title="آپلود گزارش کلی موزاییکی مشتری"
          hint="فایل Invc_621KoliMoshtryExcel — منبع مطالبات خالص و کسورات."
        />
        <UploadForm
          title="آپلود دفتر معین مطالبات (۱۲۱/۱۳۱)"
          hint="برای مقایسه‌ی مطالبات عملیاتی با سیستم مالی — فقط برای ادمین قابل مشاهده است."
        />
      </section>

      {recentUploads.length > 0 ? (
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
          <div className="mb-2 text-sm font-semibold text-[var(--ink)]">آپلودهای اخیر</div>
          <table className="w-full text-xs">
            <tbody>
              {recentUploads.map((u) => (
                <tr key={u.id} className="border-t border-[var(--line)] first:border-0">
                  <td className="py-1.5 text-[var(--ink-soft)]">{u.originalName}</td>
                  <td className="py-1.5 text-[var(--ink-soft)]">{u.uploadedBy.fullName}</td>
                  <td className="py-1.5">
                    <span
                      className={`rounded-full px-2 py-0.5 ${
                        u.status === "SUCCEEDED"
                          ? "bg-[var(--teal-soft)] text-[var(--teal)]"
                          : u.status === "FAILED"
                            ? "bg-[var(--red-soft)] text-[var(--red)]"
                            : "bg-[var(--grey-soft)] text-[var(--grey)]"
                      }`}
                    >
                      {u.status === "SUCCEEDED"
                        ? `موفق (${toFarsiDigits(u.rowCount ?? 0)} ردیف)`
                        : u.status === "FAILED"
                          ? u.errorMessage || "ناموفق"
                          : "در حال پردازش"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {!analysis ? (
        <p className="rounded-2xl border border-dashed border-[var(--line)] p-6 text-center text-[var(--ink-soft)]">
          هنوز فایلی آپلود نشده — گزارش «کلی موزاییکی مشتری» را آپلود کنید.
        </p>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <KpiTile label="مطالبات خالص کل" value={formatRial(analysis.overall.totalNet)} />
            <KpiTile label="مجموع کسورات" value={formatRial(analysis.overall.totalKosorat)} tone="gold" />
            <KpiTile label="تعداد مشتریان" value={toFarsiDigits(analysis.overall.nCustomers)} />
            <KpiTile label="تعداد کیس‌ها" value={toFarsiDigits(analysis.overall.nCases)} />
          </section>

          <section>
            <h2 className="mb-3 text-lg font-bold text-[var(--ink)]">مطالبات به تفکیک دپارتمان</h2>
            <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--panel)]">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] text-xs text-[var(--ink-soft)]">
                    <th className="px-3 py-2.5 text-start font-medium">دپارتمان</th>
                    <th className="px-3 py-2.5 text-start font-medium">مطالبات خالص</th>
                    <th className="px-3 py-2.5 text-start font-medium">کسورات</th>
                    <th className="px-3 py-2.5 text-start font-medium">تعداد کیس</th>
                    <th className="px-3 py-2.5 text-start font-medium">تعداد مشتری</th>
                    <th className="px-3 py-2.5 text-start font-medium">مطالبات بالای ۹۰ روز</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.departmentResults
                    .sort((a, b) => b.net - a.net)
                    .map((d) => {
                      const overdue90 = AGING_BUCKET_ORDER.filter((b) => b !== "0-30" && b !== "31-60" && b !== "61-90").reduce(
                        (s, b) => s + (d.aging[b] || 0),
                        0,
                      );
                      return (
                        <tr key={d.department} className="border-b border-[var(--line)] last:border-0">
                          <td className="px-3 py-2.5 font-medium">{DEPARTMENT_LABELS_FA[d.department]}</td>
                          <td className="px-3 py-2.5">{formatRial(d.net)}</td>
                          <td className="px-3 py-2.5 text-[var(--ink-soft)]">{formatRial(d.kosoratTotal)}</td>
                          <td className="px-3 py-2.5">{toFarsiDigits(d.nCases)}</td>
                          <td className="px-3 py-2.5">{toFarsiDigits(d.nCustomers)}</td>
                          <td className="px-3 py-2.5 text-[var(--red)]">{formatRial(overdue90)}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-bold text-[var(--ink)]">پرریسک‌ترین کیس‌ها (مبلغ × عمر مطالبات)</h2>
            <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--panel)]">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] text-xs text-[var(--ink-soft)]">
                    <th className="px-3 py-2.5 text-start font-medium">مشتری</th>
                    <th className="px-3 py-2.5 text-start font-medium">کیس</th>
                    <th className="px-3 py-2.5 text-start font-medium">دپارتمان</th>
                    <th className="px-3 py-2.5 text-start font-medium">مطالبات خالص</th>
                    <th className="px-3 py-2.5 text-start font-medium">عمر (روز)</th>
                    <th className="px-3 py-2.5 text-start font-medium">بازه سنی</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.topRiskCases.slice(0, 10).map((c) => (
                    <tr key={c.caseCode} className="border-b border-[var(--line)] last:border-0">
                      <td className="px-3 py-2.5">{c.customer}</td>
                      <td className="px-3 py-2.5 font-mono text-xs">{c.caseCode}</td>
                      <td className="px-3 py-2.5 text-[var(--ink-soft)]">
                        {c.department ? DEPARTMENT_LABELS_FA[c.department] : "نامشخص"}
                      </td>
                      <td className="px-3 py-2.5">{formatRial(c.net)}</td>
                      <td className="px-3 py-2.5">{c.ageDays !== null ? toFarsiDigits(c.ageDays) : "—"}</td>
                      <td className="px-3 py-2.5">
                        <span className="rounded-full bg-[var(--amber-soft)] px-2 py-0.5 text-xs text-[var(--amber)]">
                          {c.agingBucket}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-bold text-[var(--ink)]">مشتریان برتر</h2>
            <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--panel)]">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] text-xs text-[var(--ink-soft)]">
                    <th className="px-3 py-2.5 text-start font-medium">مشتری</th>
                    <th className="px-3 py-2.5 text-start font-medium">مطالبات خالص</th>
                    <th className="px-3 py-2.5 text-start font-medium">سهم از کل</th>
                    <th className="px-3 py-2.5 text-start font-medium">تعداد کیس</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.customerResults.slice(0, 15).map((c) => (
                    <tr key={c.customer} className="border-b border-[var(--line)] last:border-0">
                      <td className="px-3 py-2.5">{c.customer}</td>
                      <td className="px-3 py-2.5">{formatRial(c.net)}</td>
                      <td className="px-3 py-2.5 text-[var(--ink-soft)]">{formatPercent(c.pctOfTotal)}</td>
                      <td className="px-3 py-2.5">{toFarsiDigits(c.nCases)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {isAdmin ? (
            <section>
              <h2 className="mb-3 text-lg font-bold text-[var(--ink)]">مقایسه با دفتر معین مالی</h2>
              {!reconciliation ? (
                <p className="rounded-2xl border border-dashed border-[var(--line)] p-6 text-center text-[var(--ink-soft)]">
                  دفتر معین ۱۲۱/۱۳۱ آپلود نشده است.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--panel)]">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead>
                      <tr className="border-b border-[var(--line)] text-xs text-[var(--ink-soft)]">
                        <th className="px-3 py-2.5 text-start font-medium">مشتری</th>
                        <th className="px-3 py-2.5 text-start font-medium">عملیاتی</th>
                        <th className="px-3 py-2.5 text-start font-medium">مالی</th>
                        <th className="px-3 py-2.5 text-start font-medium">مغایرت</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reconciliation.matched
                        .filter((m) => Math.abs(m.diff) > 1000)
                        .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
                        .slice(0, 15)
                        .map((m) => (
                          <tr key={m.customer} className="border-b border-[var(--line)] last:border-0">
                            <td className="px-3 py-2.5">{m.customer}</td>
                            <td className="px-3 py-2.5">{formatRial(m.operationalNet)}</td>
                            <td className="px-3 py-2.5">{formatRial(m.financialNet)}</td>
                            <td className="px-3 py-2.5 text-[var(--red)]">{formatRial(m.diff)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                  <div className="border-t border-[var(--line)] px-3 py-2.5 text-xs text-[var(--ink-soft)]">
                    {toFarsiDigits(reconciliation.onlyInOperational.length)} مشتری فقط در سیستم عملیاتی،{" "}
                    {toFarsiDigits(reconciliation.onlyInFinancial.length)} مشتری فقط در سیستم مالی یافت شد.
                  </div>
                </div>
              )}
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

function KpiTile({ label, value, tone }: { label: string; value: string; tone?: "gold" }) {
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
      <div className="text-xs text-[var(--ink-soft)]">{label}</div>
      <div className={`mt-1 text-xl font-extrabold ${tone === "gold" ? "text-[var(--gold)]" : "text-[var(--navy)]"}`}>
        {value}
      </div>
    </div>
  );
}
