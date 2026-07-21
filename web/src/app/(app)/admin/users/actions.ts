"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import * as z from "zod";
import { requireAdmin } from "@/lib/authz";
import { prisma } from "@/lib/prisma";
import { Department, Role } from "@/generated/prisma/enums";

const usersPath = "/admin/users";

const createUserSchema = z
  .object({
    username: z.string().trim().min(3, "نام کاربری باید حداقل ۳ کاراکتر باشد."),
    fullName: z.string().trim().min(2, "نام کامل را وارد کنید."),
    password: z.string().min(6, "رمز عبور باید حداقل ۶ کاراکتر باشد."),
    role: z.enum(Role),
    department: z.union([z.enum(Department), z.literal("")]).optional(),
  })
  .refine((data) => data.role === Role.ADMIN || !!data.department, {
    message: "برای مدیر دپارتمان باید یک دپارتمان انتخاب شود.",
    path: ["department"],
  });

export type CreateUserState = { error?: string } | undefined;

export async function createUserAction(
  _prevState: CreateUserState,
  formData: FormData,
): Promise<CreateUserState> {
  await requireAdmin();

  const parsed = createUserSchema.safeParse({
    username: formData.get("username"),
    fullName: formData.get("fullName"),
    password: formData.get("password"),
    role: formData.get("role"),
    department: formData.get("department") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "اطلاعات نامعتبر است." };
  }

  const { username, fullName, password, role, department } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    return { error: "این نام کاربری قبلاً استفاده شده است." };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.create({
    data: {
      username,
      fullName,
      passwordHash,
      role,
      department: role === Role.ADMIN ? null : (department as Department),
    },
  });

  revalidatePath(usersPath);
}

export async function toggleUserActiveAction(userId: string, nextIsActive: boolean) {
  const session = await requireAdmin();
  if (session.user.id === userId && !nextIsActive) {
    throw new Error("نمی‌توانید حساب کاربری خودتان را غیرفعال کنید.");
  }
  await prisma.user.update({ where: { id: userId }, data: { isActive: nextIsActive } });
  revalidatePath(usersPath);
}

const updateRoleSchema = z
  .object({
    userId: z.string().min(1),
    role: z.enum(Role),
    department: z.union([z.enum(Department), z.literal("")]).optional(),
  })
  .refine((data) => data.role === Role.ADMIN || !!data.department, {
    message: "برای مدیر دپارتمان باید یک دپارتمان انتخاب شود.",
    path: ["department"],
  });

export async function updateUserRoleAction(formData: FormData) {
  await requireAdmin();

  const parsed = updateRoleSchema.safeParse({
    userId: formData.get("userId"),
    role: formData.get("role"),
    department: formData.get("department") ?? "",
  });
  if (!parsed.success) return;

  const { userId, role, department } = parsed.data;

  await prisma.user.update({
    where: { id: userId },
    data: {
      role,
      department: role === Role.ADMIN ? null : (department as Department),
    },
  });
  revalidatePath(usersPath);
}

export async function resetPasswordAction(formData: FormData) {
  await requireAdmin();

  const userId = formData.get("userId");
  const password = formData.get("password");
  if (typeof userId !== "string" || typeof password !== "string" || password.length < 6) {
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  revalidatePath(usersPath);
}
