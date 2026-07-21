import { requireSession } from "@/lib/authz";
import { AppHeader } from "@/components/AppHeader";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)]">
      <AppHeader
        user={{
          name: session.user.name ?? session.user.username,
          role: session.user.role,
          department: session.user.department,
        }}
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">{children}</main>
    </div>
  );
}
