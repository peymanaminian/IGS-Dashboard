import Link from "next/link";
import { signOut } from "@/auth";
import { Role } from "@/generated/prisma/enums";
import { DEPARTMENT_LABELS_FA } from "@/lib/domain/section-mapping";
import type { Department } from "@/generated/prisma/enums";

export function AppHeader({
  user,
}: {
  user: { name: string; role: Role; department: Department | null };
}) {
  const roleLabel =
    user.role === Role.ADMIN
      ? "مدیر ارشد / ادمین"
      : `مدیر دپارتمان${user.department ? " — " + DEPARTMENT_LABELS_FA[user.department] : ""}`;

  return (
    <header className="border-b border-[var(--line)] bg-[var(--panel)]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-lg font-extrabold text-[var(--navy)]">داشبورد جامع مدیریتی</span>
        </Link>

        <nav className="flex items-center gap-4 text-sm">
          {user.role === Role.ADMIN ? (
            <Link href="/admin/users" className="text-[var(--ink-soft)] hover:text-[var(--navy)]">
              مدیریت کاربران
            </Link>
          ) : null}

          <div className="flex items-center gap-2 border-e border-[var(--line)] pe-4 ps-1 text-[var(--ink-soft)]">
            <span>{user.name}</span>
            <span className="rounded-full bg-[var(--grey-soft)] px-2 py-0.5 text-xs">
              {roleLabel}
            </span>
          </div>

          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
          >
            <button
              type="submit"
              className="rounded-lg border border-[var(--line)] px-3 py-1.5 text-[var(--ink-soft)] transition hover:border-[var(--red)] hover:text-[var(--red)]"
            >
              خروج
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
