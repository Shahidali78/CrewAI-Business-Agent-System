"use client";

import { Bot, LoaderCircle, LockKeyhole } from "lucide-react";
import { useState } from "react";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const payload = (await response.json().catch(() => null)) as {
        detail?: string;
      } | null;
      if (!response.ok) {
        setError(payload?.detail || "Sign in failed.");
        return;
      }
      window.location.assign("/");
    } catch {
      setError("The sign-in service is unavailable.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#0f172a] px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white p-7 shadow-2xl sm:p-9">
        <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-teal-400 to-cyan-500 text-slate-950">
          <Bot className="size-7" />
        </span>
        <p className="mt-6 text-xs font-bold tracking-[0.2em] text-teal-600 uppercase">
          Secure workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Sign in to CrewAI
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          Enter the workspace password configured by your administrator.
        </p>

        <form onSubmit={login} className="mt-7">
          <label>
            <span className="label">Access password</span>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute top-3.5 left-3 size-4 text-slate-400" />
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="field pl-10"
                placeholder="Enter workspace password"
              />
            </div>
          </label>
          {error && (
            <p role="alert" className="mt-3 text-sm font-medium text-rose-600">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#111827] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
          >
            {loading && <LoaderCircle className="size-4 animate-spin" />}
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}
