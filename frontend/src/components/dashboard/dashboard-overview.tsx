"use client";

import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Database,
  FileText,
  Gauge,
  MessageSquareText,
  Server,
  Sparkles,
  UploadCloud,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getHealth } from "@/lib/api";
import type { HealthResponse } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";

const quickActions = [
  {
    href: "/upload",
    title: "Add knowledge",
    description: "Index PDF, TXT, or DOCX files",
    icon: UploadCloud,
    color: "bg-cyan-50 text-cyan-700",
  },
  {
    href: "/chat",
    title: "Ask the knowledge base",
    description: "Get source-grounded answers",
    icon: MessageSquareText,
    color: "bg-violet-50 text-violet-700",
  },
  {
    href: "/leads",
    title: "Qualify a lead",
    description: "Score fit, urgency, and next action",
    icon: UsersRound,
    color: "bg-amber-50 text-amber-700",
  },
  {
    href: "/proposals",
    title: "Draft a proposal",
    description: "Create a reviewed client deliverable",
    icon: FileText,
    color: "bg-emerald-50 text-emerald-700",
  },
];

const agents = [
  ["Manager Agent", "Coordinates specialist output", "bg-slate-900"],
  ["RAG Research Agent", "Retrieves document evidence", "bg-cyan-500"],
  ["Lead Qualification Agent", "Scores and routes opportunities", "bg-amber-500"],
  ["Proposal Agent", "Builds client-ready proposals", "bg-violet-500"],
  ["Quality Checker Agent", "Validates every final output", "bg-emerald-500"],
];

function StatCard({
  label,
  value,
  note,
  icon: Icon,
  loading,
}: {
  label: string;
  value: string;
  note: string;
  icon: LucideIcon;
  loading?: boolean;
}) {
  return (
    <div className="surface p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            {label}
          </p>
          {loading ? (
            <div className="mt-3 h-8 w-20 animate-pulse rounded-lg bg-slate-200" />
          ) : (
            <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              {value}
            </p>
          )}
          <p className="mt-2 text-xs text-slate-500">{note}</p>
        </div>
        <span className="grid size-11 place-items-center rounded-xl bg-slate-100 text-slate-700">
          <Icon className="size-5" />
        </span>
      </div>
    </div>
  );
}

export function DashboardOverview() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState(false);

  useEffect(() => {
    let active = true;
    getHealth()
      .then((response) => {
        if (active) {
          setHealth(response);
          setHealthError(false);
        }
      })
      .catch(() => {
        if (active) {
          setHealthError(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <PageHeader
        eyebrow="Dashboard"
        title="Your AI operations crew"
        description="One workspace to turn business documents, sales inquiries, and client briefs into grounded, structured outcomes."
        action={
          <Link
            href="/chat"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-teal-500/15 transition hover:bg-teal-400"
          >
            <Sparkles className="size-4" />
            Start a workflow
          </Link>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="API status"
          value={healthError ? "Offline" : health ? "Healthy" : "..."}
          note={healthError ? "Start FastAPI on port 8000" : "FastAPI service connection"}
          icon={Server}
          loading={!health && !healthError}
        />
        <StatCard
          label="Knowledge chunks"
          value={String(health?.vector_documents ?? 0)}
          note="Stored in persistent ChromaDB"
          icon={Database}
          loading={!health && !healthError}
        />
        <StatCard
          label="Specialist agents"
          value="5"
          note="Managed quality-controlled crew"
          icon={Bot}
        />
        <StatCard
          label="Core workflows"
          value="3"
          note="RAG chat, qualification, proposals"
          icon={Gauge}
        />
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_0.8fr]">
        <div className="surface overflow-hidden">
          <div className="border-b border-slate-100 p-5 sm:p-6">
            <p className="text-lg font-bold text-slate-900">Quick actions</p>
            <p className="mt-1 text-sm text-slate-500">
              Launch a complete CrewAI workflow.
            </p>
          </div>
          <div className="grid gap-px bg-slate-100 sm:grid-cols-2">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="group flex items-start gap-4 bg-white p-5 transition hover:bg-slate-50 sm:p-6"
                >
                  <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${action.color}`}>
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      {action.title}
                      <ArrowRight className="size-4 text-slate-300 transition group-hover:translate-x-1 group-hover:text-teal-600" />
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                      {action.description}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="surface p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-lg font-bold text-slate-900">Agent roster</p>
              <p className="mt-1 text-sm text-slate-500">Ready for delegation</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              5 active
            </span>
          </div>
          <div className="mt-5 space-y-4">
            {agents.map(([name, description, color]) => (
              <div key={name} className="flex items-center gap-3">
                <span className={`size-2.5 shrink-0 rounded-full ${color}`} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">{name}</p>
                  <p className="truncate text-xs text-slate-500">{description}</p>
                </div>
                <CheckCircle2 className="ml-auto size-4 shrink-0 text-emerald-500" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="muted-grid surface mt-6 overflow-hidden p-5 sm:p-7">
        <div className="grid items-center gap-6 lg:grid-cols-[0.75fr_1.6fr]">
          <div>
            <p className="text-xs font-bold tracking-[0.18em] text-teal-600 uppercase">
              Workflow architecture
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              Evidence in. Reviewed action out.
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Each workflow passes through a specialist, manager review, and a final
              quality check before the structured response reaches this dashboard.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["01", "Ground", "Retrieve facts or capture the brief"],
              ["02", "Reason", "Specialist and manager collaborate"],
              ["03", "Deliver", "Quality-checked structured output"],
            ].map(([number, title, text]) => (
              <div key={number} className="rounded-2xl border border-slate-200 bg-white/90 p-4">
                <span className="text-xs font-bold text-teal-600">{number}</span>
                <p className="mt-2 text-sm font-bold text-slate-900">{title}</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

