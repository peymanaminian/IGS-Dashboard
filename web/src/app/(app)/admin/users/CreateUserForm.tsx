"use client";

import { useActionState } from "react";
import { createUserAction } from "./actions";
import { Role, Department } from "@/generated/prisma/enums";
import { DEPARTMENT_LABELS_FA } from "@/lib/domain/section-mapping";

const inputClass =
  "rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--navy)] focus:ring-2 focus:ring-[var(--navy-2)]/15";

export function CreateUserForm() {
  const [state, formAction, pending] = useActionState(createUserAction, undefined);

  return (
    <form
      action={formAction}
      className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 sm:grid-cols-2 lg:grid-cols-6"
    >
      <div className="flex flex-col gap-1 lg:col-span-1">
        <label className="text-xs font-medium text-[var(--ink-soft)]">نام کاربری</label>
        <input name="username" required className={inputClass} />
      </div>

      <div className="flex flex-col gap-1 lg:col-span-1">
        <label className="text-xs font-medium text-[var(--ink-soft)]">نام کامل</label>
        <input name="fullName" required className={inputClass} />
      </div>

      <div className="flex flex-col gap-1 lg:col-span-1">
        <label className="text-xs font-medium text-[var(--ink-soft)]">رمز عبور</label>
        <input name="password" type="password" required className={inputClass} />
      </div>

      <div className="flex flex-col gap-1 lg:col-span-1">
        <label className="text-xs font-medium text-[var(--ink-soft)]">نقش</label>
        <select name="role" defaultValue={Role.DEPARTMENT_MANAGER} className={inputClass}>
          <option value={Role.ADMIN}>مدیر ارشد / ادمین</option>
          <option value={Role.DEPARTMENT_MANAGER}>مدیر دپارتمان</option>
        </select>
      </div>

      <div className="flex flex-col gap-1 lg:col-span-1">
        <label className="text-xs font-medium text-[var(--ink-soft)]">دپارتمان</label>
        <select name="department" defaultValue="" className={inputClass}>
          <option value="">—</option>
          {Object.values(Department).map((dept) => (
            <option key={dept} value={dept}>
              {DEPARTMENT_LABELS_FA[dept]}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-end lg:col-span-1">
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-[var(--navy)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--navy-2)] disabled:opacity-60"
        >
          {pending ? "در حال ثبت..." : "افزودن کاربر"}
        </button>
      </div>

      {state?.error ? (
        <p className="col-span-full rounded-lg bg-[var(--red-soft)] px-3.5 py-2 text-sm text-[var(--red)]">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
