import { ArrowLeft, FileQuestion } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <section className="surface muted-grid grid min-h-[520px] place-items-center p-7 text-center">
      <div className="max-w-md">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-slate-100 text-slate-600">
          <FileQuestion className="size-8" />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-slate-900">Page not found</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          The requested workspace page does not exist or has moved.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#111827] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
        >
          <ArrowLeft className="size-4" />
          Back to dashboard
        </Link>
      </div>
    </section>
  );
}
