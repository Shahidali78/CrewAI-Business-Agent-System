"use client";

import type { LucideIcon } from "lucide-react";
import {
  Bot,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Settings2,
  Sparkles,
  UploadCloud,
  UsersRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getHealth } from "@/lib/api";

const navigation: Array<{
  href: string;
  label: string;
  icon: LucideIcon;
}> = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/upload", label: "Upload Documents", icon: UploadCloud },
  { href: "/chat", label: "Chat with Documents", icon: MessageSquareText },
  { href: "/leads", label: "Lead Qualification", icon: UsersRound },
  { href: "/proposals", label: "Proposal Generator", icon: FileText },
  { href: "/automation", label: "Automation Settings", icon: Settings2 },
];

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="CrewAI home">
      <span className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-teal-400 to-cyan-500 text-slate-950 shadow-lg shadow-teal-500/20">
        <Bot className="size-6" strokeWidth={2.2} />
      </span>
      <span>
        <span className="block text-[0.68rem] font-bold tracking-[0.24em] text-teal-300 uppercase">
          CrewAI
        </span>
        <span className="block text-sm font-semibold text-white">
          Business Agents
        </span>
      </span>
    </Link>
  );
}

function SidebarContent({
  onNavigate,
  showSignOut,
  onSignOut,
}: {
  onNavigate?: () => void;
  showSignOut?: boolean;
  onSignOut?: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pt-7 pb-8">
        <Brand />
      </div>

      <nav className="flex-1 space-y-1.5 px-4" aria-label="Main navigation">
        {navigation.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
                active
                  ? "bg-white/10 text-white shadow-sm"
                  : "text-slate-400 hover:bg-white/6 hover:text-slate-100"
              }`}
            >
              <Icon
                className={`size-[1.15rem] ${
                  active ? "text-teal-300" : "text-slate-500 group-hover:text-slate-300"
                }`}
              />
              {item.label}
              {active && (
                <span className="ml-auto size-1.5 rounded-full bg-teal-300" />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-4">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-teal-200">
            <Sparkles className="size-4" />
            Five-agent crew
          </div>
          <p className="text-xs leading-5 text-slate-400">
            RAG research, lead scoring, proposal writing, management, and quality
            review in one workspace.
          </p>
          <div className="mt-4 flex items-center gap-2 text-[0.7rem] text-slate-300">
            <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
            Secure API workspace
          </div>
        </div>
        {showSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="mt-2 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-400 hover:bg-white/6 hover:text-white"
          >
            <LogOut className="size-4" />
            Sign out
          </button>
        )}
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [authRequired, setAuthRequired] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    if (pathname === "/login") {
      return;
    }
    let active = true;
    const checkBackend = () => {
      getHealth()
        .then(() => {
          if (active) setBackendOnline(true);
        })
        .catch(() => {
          if (active) setBackendOnline(false);
        });
    };
    checkBackend();
    const interval = window.setInterval(checkBackend, 30_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [pathname]);

  useEffect(() => {
    fetch("/api/auth/status", { cache: "no-store" })
      .then((response) => response.json())
      .then((status: { auth_required?: boolean }) => {
        setAuthRequired(Boolean(status.auth_required));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileOpen]);

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    window.location.assign("/login");
  }

  if (pathname === "/login") {
    return children;
  }

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 border-r border-white/5 bg-[#111827] lg:block">
        <SidebarContent showSignOut={authRequired} onSignOut={signOut} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="relative h-full w-[86%] max-w-72 bg-[#111827] shadow-2xl"
          >
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setMobileOpen(false)}
              className="absolute top-6 right-4 rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="size-5" />
            </button>
            <SidebarContent
              onNavigate={() => setMobileOpen(false)}
              showSignOut={authRequired}
              onSignOut={signOut}
            />
          </aside>
        </div>
      )}

      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-[#f4f6fa]/88 backdrop-blur-xl">
          <div className="flex h-18 items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation"
                className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 shadow-sm lg:hidden"
                onClick={() => setMobileOpen(true)}
              >
                <Menu className="size-5" />
              </button>
              <div>
                <p className="text-xs font-semibold tracking-[0.16em] text-slate-400 uppercase">
                  Operations workspace
                </p>
                <p className="hidden text-sm font-semibold text-slate-700 sm:block">
                  AI-powered business workflows
                </p>
              </div>
            </div>

            <div
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                backendOnline === false
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : backendOnline === true
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-white text-slate-500"
              }`}
            >
              <span
                className={`size-2 rounded-full ${
                  backendOnline === false
                    ? "bg-rose-500"
                    : backendOnline === true
                      ? "bg-emerald-500"
                      : "animate-pulse bg-slate-400"
                }`}
              />
              {backendOnline === false
                ? "Backend unavailable"
                : backendOnline === true
                  ? "Backend connected"
                  : "Checking backend"}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
