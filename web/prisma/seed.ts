import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { Role } from "../src/generated/prisma/enums";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const username = process.env.SEED_ADMIN_USERNAME ?? "admin";
  const password = process.env.SEED_ADMIN_PASSWORD ?? "admin12345";
  const fullName = process.env.SEED_ADMIN_FULLNAME ?? "مدیر ارشد";

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    console.log(`کاربر ادمین "${username}" از قبل وجود دارد؛ کاری انجام نشد.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: { username, fullName, passwordHash, role: Role.ADMIN, isActive: true },
  });

  console.log(`کاربر ادمین ایجاد شد: ${username} / ${password}`);
  console.log("بعد از اولین ورود، رمز عبور را از پنل مدیریت کاربران تغییر دهید.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
