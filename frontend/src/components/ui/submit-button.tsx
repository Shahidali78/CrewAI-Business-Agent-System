import { LoaderCircle } from "lucide-react";

export function SubmitButton({
  loading,
  children,
  loadingText = "Working...",
  className = "",
}: {
  loading: boolean;
  children: React.ReactNode;
  loadingText?: string;
  className?: string;
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#111827] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {loading && <LoaderCircle className="size-4 animate-spin" />}
      {loading ? loadingText : children}
    </button>
  );
}

