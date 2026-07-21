"use client";

import { useState, useTransition } from "react";
import { toggleUserActiveAction, updateUserRoleAction, resetPasswordAction } from "./actions";
import { Role, Department } from "@/generated/prisma/enums";
import { DEPARTMENT_LABELS_FA } from "@/lib/domain/section-mapping";

const selectClass =
  "rounded-lg border border-[var(--line)] bg-white px-2.5 py-1.5 text-sm outline-none focus:border-[var(--navy)]";

type UserRowData = {
  id: string;
  username: string;
  fullName: string;
  role: Role;
  department: Department | null;
  isActive: boolean;
};

export function UserRow({ user, isSelf }: { user: UserRowData; isSelf: boolean }) {
  const [isPending, startTransition] = useTransition();
  const [role, setRole] = useState<Role>(user.role);
  const [showResetPassword, setShowResetPassword] = useState(false);

  return (
    <tr className="border-b border-[var(--line)] last:border-0">
      <td className="px-3 py-3">
        <div className="font-medium text-[var(--ink)]">{user.fullName}</div>
        <div className="text-xs text-[var(--ink-soft)]">{user.username}</div>
      </td>

      <td className="px-3 py-3">
        <form action={updateUserRoleAction} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="userId" value={user.id} />
          <select
            name="role"
            defaultValue={user.role}
            onChange={(e) => setRole(e.target.value as Role)}
            className={selectClass}
          >
            <option value={Role.ADMIN}>مدیر ارشد / ادمین</option>
            <option value={Role.DEPARTMENT_MANAGER}>مدیر دپارتمان</option>
          </select>
          {role === Role.DEPARTMENT_MANAGER ? (
            <select name="department" defaultValue={user.department ?? ""} className={selectClass}>
              <option value="">—</option>
              {Object.values(Department).map((dept) => (
                <option key={dept} value={dept}>
                  {DEPARTMENT_LABELS_FA[dept]}
                </option>
              ))}
            </select>
          ) : null}
          <button
            type="submit"
            className="rounded-lg border border-[var(--line)] px-2.5 py-1.5 text-xs text-[var(--ink-soft)] hover:border-[var(--navy)] hover:text-[var(--navy)]"
          >
            ذخیره
          </button>
        </form>
      </td>

      <td className="px-3 py-3">
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            user.isActive ? "bg-[var(--teal-soft)] text-[var(--teal)]" : "bg-[var(--grey-soft)] text-[var(--grey)]"
          }`}
        >
          {user.isActive ? "فعال" : "غیرفعال"}
        </span>
      </td>

      <td className="px-3 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isPending || (isSelf && user.isActive)}
            onClick={() =>
              startTransition(async () => {
                await toggleUserActiveAction(user.id, !user.isActive);
              })
            }
            className="rounded-lg border border-[var(--line)] px-2.5 py-1.5 text-xs text-[var(--ink-soft)] hover:border-[var(--navy)] hover:text-[var(--navy)] disabled:opacity-50"
          >
            {user.isActive ? "غیرفعال‌کردن" : "فعال‌کردن"}
          </button>

          <button
            type="button"
            onClick={() => setShowResetPassword((v) => !v)}
            className="rounded-lg border border-[var(--line)] px-2.5 py-1.5 text-xs text-[var(--ink-soft)] hover:border-[var(--navy)] hover:text-[var(--navy)]"
          >
            تغییر رمز
          </button>
        </div>

        {showResetPassword ? (
          <form
            action={resetPasswordAction}
            className="mt-2 flex items-center gap-2"
            onSubmit={() => setShowResetPassword(false)}
          >
            <input type="hidden" name="userId" value={user.id} />
            <input
              type="password"
              name="password"
              placeholder="رمز عبور جدید"
              minLength={6}
              required
              className="rounded-lg border border-[var(--line)] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[var(--navy)]"
            />
            <button
              type="submit"
              className="rounded-lg bg-[var(--navy)] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--navy-2)]"
            >
              ثبت
            </button>
          </form>
        ) : null}
      </td>
    </tr>
  );
}
