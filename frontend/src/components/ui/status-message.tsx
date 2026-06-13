import { AlertCircle, CheckCircle2, Info } from "lucide-react";

export function StatusMessage({
  type,
  title,
  message,
}: {
  type: "success" | "error" | "info";
  title: string;
  message: string;
}) {
  const styles = {
    success: {
      wrapper: "border-emerald-200 bg-emerald-50 text-emerald-800",
      icon: CheckCircle2,
    },
    error: {
      wrapper: "border-rose-200 bg-rose-50 text-rose-800",
      icon: AlertCircle,
    },
    info: {
      wrapper: "border-sky-200 bg-sky-50 text-sky-800",
      icon: Info,
    },
  }[type];
  const Icon = styles.icon;
  const liveRole = type === "error" ? "alert" : "status";

  return (
    <div
      role={liveRole}
      aria-live={type === "error" ? "assertive" : "polite"}
      className={`flex gap-3 rounded-xl border p-4 ${styles.wrapper}`}
    >
      <Icon className="mt-0.5 size-5 shrink-0" />
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-1 text-sm leading-5 opacity-80">{message}</p>
      </div>
    </div>
  );
}
