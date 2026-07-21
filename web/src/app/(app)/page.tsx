import Link from "next/link";
import { requireSession } from "@/lib/authz";
import { Role } from "@/generated/prisma/enums";
import { DEPARTMENT_LABELS_FA } from "@/lib/domain/section-mapping";
import { DOMAIN_META, DOMAIN_ORDER } from "@/lib/domain/domains";

export default async function HomePage() {
  const session = await requireSession();
  const { user } = session;

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h1 className="text-2xl font-extrabold text-[var(--navy)]">نمای کلی شرکت بازرسی</h1>
        <p className="mt-1 text-[var(--ink-soft)]">
          {user.role === Role.ADMIN
            ? "دسترسی کامل به هر ۵ حوزه گزارش‌گیری."
            : `دسترسی به دیتای دپارتمان ${
                user.department ? DEPARTMENT_LABELS_FA[user.department] : "—"
              }.`}
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DOMAIN_ORDER.map((domain) => {
          const meta = DOMAIN_META[domain];
          return (
            <Link
              key={domain}
              href={meta.isBuilt ? meta.href : "#"}
              aria-disabled={!meta.isBuilt}
              className={`rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-sm transition ${
                meta.isBuilt
                  ? "hover:-translate-y-0.5 hover:shadow-md"
                  : "pointer-events-none opacity-60"
              }`}
            >
              <div className="mb-3 text-2xl">{meta.icon}</div>
              <div className="mb-1 flex items-center gap-2 text-lg font-bold text-[var(--ink)]">
                {meta.label}
              </div>
              <div className="text-sm text-[var(--ink-soft)]">
                {meta.isBuilt ? "مشاهده گزارش" : "به‌زودی"}
              </div>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
