import { requireAdmin } from "@/lib/authz";
import { prisma } from "@/lib/prisma";
import { CreateUserForm } from "./CreateUserForm";
import { UserRow } from "./UserRow";

export default async function UsersAdminPage() {
  const session = await requireAdmin();

  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" } });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--navy)]">مدیریت کاربران</h1>
        <p className="mt-1 text-[var(--ink-soft)]">
          ایجاد کاربر جدید، تعیین نقش و دپارتمان، و مدیریت دسترسی.
        </p>
      </div>

      <CreateUserForm />

      <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--panel)]">
        <table className="w-full min-w-[720px] text-start text-sm">
          <thead>
            <tr className="border-b border-[var(--line)] text-start text-xs text-[var(--ink-soft)]">
              <th className="px-3 py-3 text-start font-medium">کاربر</th>
              <th className="px-3 py-3 text-start font-medium">نقش و دپارتمان</th>
              <th className="px-3 py-3 text-start font-medium">وضعیت</th>
              <th className="px-3 py-3 text-start font-medium">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <UserRow key={user.id} user={user} isSelf={user.id === session.user.id} />
            ))}
            {users.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-6 text-center text-[var(--ink-soft)]">
                  هنوز کاربری ثبت نشده است.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
