import { LoginForm } from "./LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 rounded-2xl bg-gradient-to-br from-[var(--navy)] via-[var(--navy-2)] to-[#2b4a6f] px-6 py-8 text-center text-white shadow-lg">
          <p className="mb-1 text-xs font-semibold tracking-wide text-[var(--gold-soft)] uppercase">
            شرکت بازرسی
          </p>
          <h1 className="text-xl font-extrabold">داشبورد جامع مدیریتی</h1>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-6 shadow-sm">
          <LoginForm callbackUrl={callbackUrl ?? "/"} />
        </div>
      </div>
    </main>
  );
}
