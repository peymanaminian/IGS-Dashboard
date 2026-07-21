import type { Department, Role } from "@/generated/prisma/enums";
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    username: string;
    role: Role;
    department: Department | null;
  }

  interface Session {
    user: {
      id: string;
      username: string;
      role: Role;
      department: Department | null;
    } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id: string;
    username: string;
    role: Role;
    department: Department | null;
  }
}
