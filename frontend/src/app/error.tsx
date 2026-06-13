"use client";

import { AlertTriangle, RotateCw } from "lucide-react";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="surface muted-grid grid min-h-[520px] place-items-center p-7 text-center">
      <div className="max-w-md">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-rose-50 text-rose-600">
          <AlertTriangle className="size-8" />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-slate-900">
          This workspace hit an error
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Your data was not submitted again. Retry the screen when you are ready.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#111827] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
        >
          <RotateCw className="size-4" />
          Retry
        </button>
      </div>
    </section>
  );
}
