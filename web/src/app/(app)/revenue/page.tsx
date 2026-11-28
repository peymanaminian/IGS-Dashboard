import { requireSession } from "@/lib/authz";
import { prisma } from "@/lib/prisma";
import { Domain, Role, UploadStatus } from "@/generated/prisma/enums";
import { departmentOfCaseCode, DEPARTMENT_LABELS_FA } from "@/lib/domain/section-mapping";
import { analyzeRevenue, revenueBreakdownForYear } from "@/lib/domain/revenue/analyze";
import { formatRial, formatPercent } from "@/lib/domain/format";
import { toFarsiDigits } from "@/lib/domain/jalali";
import { UploadForm } from "./UploadForm";
import { YearFilter } from "./YearFilter";

async function findLatestSalesInvoiceUpload() {
  // فایل «گزارش کلی موزاییکی مشتری» بین دامنه‌ی درآمد و مطالبات مشترک است — اگر از هرکدام
  // آپلود شده باشد، جدیدترین‌شان اینجا هم استفاده می‌شود و نیازی به آپلود دوباره نیست.
  return prisma.upload.findFirst({
    where: {
      domain: { in: [Domain.REVENUE, Domain.RECEIVABLES] },
      fileType: "sales_invoices",
      status: UploadStatus.SUCCEEDED,
    },
    orderBy: { createdAt: "desc" },
  });
}

export default async function RevenuePage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const session = await requireSession();
  const isAdmin = session.user.role === Role.ADMIN;
  const { year: yearParam } = await searchParams;

  const [upload, recentUploads] = await Promise.all([
    findLatestSalesInvoiceUpload(),
    prisma.upload.findMany({
      where: { domain: "REVENUE" },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { uploadedBy: { select: { fullName: true } } },
    }),
  ]);

  const rows = upload ? await prisma.salesInvoiceRow.findMany({ where: { uploadId: upload.id } }) : [];

  const scopedRows = isAdmin
    ? rows
    : rows.filter((r) => r.caseCode && departmentOfCaseCode(r.caseCode) === session.user.department);

  const invoiceInputs = scopedRows.map((r) => ({
    invoiceNo: r.invoiceNo,
    customerRaw: r.customerRaw,
    caseCode: r.caseCode,
    dateJalali: r.dateJalali,
    isCancelled: r.isCancelled,
    invoiceAfterDiscount: r.invoiceAfterDiscount.toNumber(),
  }));

  const analysis = invoiceInputs.length ? analyzeRevenue(invoiceInputs) : null;

  const requestedYear = yearParam ? Number(yearParam) : null;
  const selectedYear =
    requestedYear && analysis?.availableYears.includes(requestedYear)
      ? requestedYear
      : (analysis?.availableYears[0] ?? null);

  const yearData = analysis && selectedYear ? analysis.byYear[selectedYear] : null;
  const breakdown = invoiceInputs.length && selectedYear ? revenueBreakdownForYear(invoiceInputs, selectedYear) : null;
  const maxMonthTotal = yearData ? Math.max(...yearData.months.map((m) => m.total), 1) : 1;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--navy)]">گزارش درآمد</h1>
        <p className="mt-1 text-[var(--ink-soft)]">
          {isAdmin ? "درآمد همه‌ی دپارتمان‌ها" : "درآمد دپارتمان شما"} — معیار: مبلغ صورتحساب پس از تخفیف.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <UploadForm
          title="آپلود گزارش کلی موزاییکی مشتری"
          hint="فایل Invc_621KoliMoshtryExcel — همان فایل مطالبات، منبع مشترک درآمد ماهانه."
        />
      </section>

      {recentUploads.length > 0 ? (
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
          <div className="mb-2 text-sm font-semibold text-[var(--ink)]">آپلودهای اخیر (حوزه درآمد)</div>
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

      {!analysis || !yearData || !selectedYear ? (
        <p className="rounded-2xl border border-dashed border-[var(--line)] p-6 text-center text-[var(--ink-soft)]">
          هنوز فایلی آپلود نشده — گزارش «کلی موزاییکی مشتری» را آپلود کنید.
        </p>
      ) : (
        <>
          <section className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[var(--ink)]">روند ماهانه درآمد</h2>
            <YearFilter years={analysis.availableYears} selected={selectedYear} />
          </section>

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <KpiTile label={`درآمد سال ${toFarsiDigits(selectedYear)}`} value={formatRial(yearData.total)} />
            <KpiTile
              label="تغییر نسبت به سال قبل"
              value={yearData.changePct !== null ? formatPercent(yearData.changePct) : "—"}
              tone={yearData.changeAmount !== null && yearData.changeAmount < 0 ? "red" : "teal"}
            />
            <KpiTile label="تعداد صورتحساب" value={toFarsiDigits(yearData.nInvoices)} />
            <KpiTile
              label="میانگین درآمد ماهانه"
              value={formatRial(yearData.total / (yearData.months.length || 1))}
              tone="gold"
            />
          </section>

          <section>
            <h3 className="mb-3 text-base font-bold text-[var(--ink)]">تغییرات ماه‌به‌ماه</h3>
            <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--panel)]">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] text-xs text-[var(--ink-soft)]">
                    <th className="px-3 py-2.5 text-start font-medium">ماه</th>
                    <th className="px-3 py-2.5 text-start font-medium">درآمد</th>
                    <th className="px-3 py-2.5 text-start font-medium">تغییر نسبت به ماه قبل</th>
                    <th className="px-3 py-2.5 text-start font-medium">درصد تغییر</th>
                    <th className="px-3 py-2.5 text-start font-medium">تعداد صورتحساب</th>
                    <th className="px-3 py-2.5 text-start font-medium"></th>
                  </tr>
                </thead>
                <tbody>
                  {yearData.months.map((m) => (
                    <tr key={m.month} className="border-b border-[var(--line)] last:border-0">
                      <td className="px-3 py-2.5 font-medium">{m.monthLabel}</td>
                      <td className="px-3 py-2.5">{formatRial(m.total)}</td>
                      <td
                        className={`px-3 py-2.5 ${
                          m.changeAmount === null
                            ? "text-[var(--ink-soft)]"
                            : m.changeAmount >= 0
                              ? "text-[var(--teal)]"
                              : "text-[var(--red)]"
                        }`}
                      >
                        {m.changeAmount === null ? "—" : formatRial(m.changeAmount)}
                      </td>
                      <td
                        className={`px-3 py-2.5 ${
                          m.changePct === null
                            ? "text-[var(--ink-soft)]"
                            : m.changePct >= 0
                              ? "text-[var(--teal)]"
                              : "text-[var(--red)]"
                        }`}
                      >
                        {m.changePct === null ? "—" : `${m.changePct >= 0 ? "+" : ""}${formatPercent(m.changePct)}`}
                      </td>
                      <td className="px-3 py-2.5">{toFarsiDigits(m.nInvoices)}</td>
                      <td className="px-3 py-2.5">
                        <div className="h-2 w-28 overflow-hidden rounded-full bg-[var(--grey-soft)]">
                          <div
                            className="h-full rounded-full bg-[var(--navy)]"
                            style={{ width: `${Math.max((m.total / maxMonthTotal) * 100, 2)}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {breakdown ? (
            <>
              <section>
                <h2 className="mb-3 text-lg font-bold text-[var(--ink)]">درآمد به تفکیک دپارتمان</h2>
                <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--panel)]">
                  <table className="w-full min-w-[520px] text-sm">
                    <thead>
                      <tr className="border-b border-[var(--line)] text-xs text-[var(--ink-soft)]">
                        <th className="px-3 py-2.5 text-start font-medium">دپارتمان</th>
                        <th className="px-3 py-2.5 text-start font-medium">درآمد</th>
                        <th className="px-3 py-2.5 text-start font-medium">سهم از کل</th>
                        <th className="px-3 py-2.5 text-start font-medium">تعداد صورتحساب</th>
                      </tr>
                    </thead>
                    <tbody>
                      {breakdown.departmentResults.map((d) => (
                        <tr key={d.department} className="border-b border-[var(--line)] last:border-0">
                          <td className="px-3 py-2.5 font-medium">{DEPARTMENT_LABELS_FA[d.department]}</td>
                          <td className="px-3 py-2.5">{formatRial(d.total)}</td>
                          <td className="px-3 py-2.5 text-[var(--ink-soft)]">{formatPercent(d.pctOfTotal)}</td>
                          <td className="px-3 py-2.5">{toFarsiDigits(d.nInvoices)}</td>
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
                        <th className="px-3 py-2.5 text-start font-medium">درآمد</th>
                        <th className="px-3 py-2.5 text-start font-medium">سهم از کل</th>
                        <th className="px-3 py-2.5 text-start font-medium">تعداد صورتحساب</th>
                      </tr>
                    </thead>
                    <tbody>
                      {breakdown.topCustomers.map((c) => (
                        <tr key={c.customer} className="border-b border-[var(--line)] last:border-0">
                          <td className="px-3 py-2.5">{c.customer}</td>
                          <td className="px-3 py-2.5">{formatRial(c.total)}</td>
                          <td className="px-3 py-2.5 text-[var(--ink-soft)]">{formatPercent(c.pctOfTotal)}</td>
                          <td className="px-3 py-2.5">{toFarsiDigits(c.nInvoices)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}

function KpiTile({ label, value, tone }: { label: string; value: string; tone?: "gold" | "red" | "teal" }) {
  const toneClass =
    tone === "gold"
      ? "text-[var(--gold)]"
      : tone === "red"
        ? "text-[var(--red)]"
        : tone === "teal"
          ? "text-[var(--teal)]"
          : "text-[var(--navy)]";
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
      <div className="text-xs text-[var(--ink-soft)]">{label}</div>
      <div className={`mt-1 text-xl font-extrabold ${toneClass}`}>{value}</div>
    </div>
  );
}
