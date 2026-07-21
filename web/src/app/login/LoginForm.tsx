"use client";

import { useActionState } from "react";
import { loginAction } from "./actions";

export function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, formAction, pending] = useActionState(loginAction, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="username" className="text-sm font-medium text-[var(--ink-soft)]">
          نام کاربری
        </label>
        <input
          id="username"
          name="username"
          type="text"
          required
          autoComplete="username"
          className="rounded-lg border border-[var(--line)] bg-white px-3.5 py-2.5 text-[15px] outline-none focus:border-[var(--navy)] focus:ring-2 focus:ring-[var(--navy-2)]/15"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-medium text-[var(--ink-soft)]">
          رمز عبور
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="rounded-lg border border-[var(--line)] bg-white px-3.5 py-2.5 text-[15px] outline-none focus:border-[var(--navy)] focus:ring-2 focus:ring-[var(--navy-2)]/15"
        />
      </div>

      {state?.error ? (
        <p className="rounded-lg bg-[var(--red-soft)] px-3.5 py-2.5 text-sm text-[var(--red)]">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-2 rounded-lg bg-[var(--navy)] px-4 py-2.5 text-[15px] font-semibold text-white transition hover:bg-[var(--navy-2)] disabled:opacity-60"
      >
        {pending ? "در حال ورود..." : "ورود"}
      </button>
    </form>
  );
}
