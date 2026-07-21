import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Role } from "@/generated/prisma/enums";

/** جلسه‌ی جاری را برمی‌گرداند؛ اگر کاربر لاگین نکرده باشد به صفحه‌ی ورود هدایت می‌کند. */
export async function requireSession() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  return session;
}

/** مثل requireSession، ولی فقط برای نقش ادمین؛ در غیر این‌صورت ۴۰۴ نمایش می‌دهد. */
export async function requireAdmin() {
  const session = await requireSession();
  if (session.user.role !== Role.ADMIN) {
    redirect("/");
  }
  return session;
}
