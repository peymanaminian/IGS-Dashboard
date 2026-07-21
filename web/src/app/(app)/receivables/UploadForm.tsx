"use client";

import { useActionState, useRef } from "react";
import { uploadReceivablesFileAction } from "./actions";

export function UploadForm({ title, hint }: { title: string; hint: string }) {
  const [state, formAction, pending] = useActionState(uploadReceivablesFileAction, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={async (formData) => {
        await formAction(formData);
        formRef.current?.reset();
      }}
      className="flex flex-col gap-2 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4"
    >
      <div className="text-sm font-semibold text-[var(--ink)]">{title}</div>
      <p className="text-xs text-[var(--ink-soft)]">{hint}</p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <input
          type="file"
          name="file"
          accept=".xls,.xlsx"
          required
          className="flex-1 text-xs file:me-3 file:rounded-lg file:border-0 file:bg-[var(--navy)] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-[var(--navy)] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--navy-2)] disabled:opacity-60"
        >
          {pending ? "در حال آپلود..." : "آپلود"}
        </button>
      </div>
      {state?.error ? <p className="text-xs text-[var(--red)]">{state.error}</p> : null}
    </form>
  );
}
