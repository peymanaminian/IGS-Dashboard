"use client";

import { usePathname, useRouter } from "next/navigation";
import { toFarsiDigits } from "@/lib/domain/jalali";

export function YearFilter({ years, selected }: { years: number[]; selected: number | null }) {
  const router = useRouter();
  const pathname = usePathname();

  if (years.length === 0) return null;

  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-[var(--ink-soft)]">سال:</span>
      <select
        value={selected ?? ""}
        onChange={(e) => router.push(`${pathname}?year=${e.target.value}`)}
        className="rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2.5 py-1.5 text-sm font-semibold text-[var(--ink)]"
      >
        {years.map((y) => (
          <option key={y} value={y}>
            {toFarsiDigits(y)}
          </option>
        ))}
      </select>
    </label>
  );
}
