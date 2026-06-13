"use client";

import {
  Check,
  CheckCircle2,
  Clipboard,
  ClipboardCheck,
  FileText,
  Mail,
  Route,
  Send,
  Sparkles,
  Tags,
} from "lucide-react";
import { useState } from "react";
import { errorMessage, generateProposal } from "@/lib/api";
import type {
  ProposalRequest,
  ProposalResponse,
  ProposalResult,
  ProposalTone,
} from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { StatusMessage } from "@/components/ui/status-message";
import { SubmitButton } from "@/components/ui/submit-button";

function optional(value: FormDataEntryValue | null): string | undefined {
  const text = String(value || "").trim();
  return text || undefined;
}

function lines(value: FormDataEntryValue | null): string[] {
  return String(value || "")
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function proposalText(result: ProposalResult): string {
  return [
    result.title,
    "",
    "EXECUTIVE SUMMARY",
    result.executive_summary,
    "",
    "SCOPE",
    ...result.scope.map((item) => `- ${item}`),
    "",
    "DELIVERABLES",
    ...result.deliverables.map((item) => `- ${item}`),
    "",
    "TIMELINE",
    result.timeline,
    "",
    "PRICING",
    result.pricing,
    "",
    "ASSUMPTIONS",
    ...result.assumptions.map((item) => `- ${item}`),
    "",
    "NEXT STEPS",
    ...result.next_steps.map((item) => `- ${item}`),
    "",
    "CLIENT EMAIL",
    result.client_email,
  ].join("\n");
}

function ProposalList({
  title,
  items,
}: {
  title: string;
  items: string[];
}) {
  return (
    <section>
      <h3 className="text-xs font-bold tracking-[0.16em] text-slate-400 uppercase">{title}</h3>
      <ul className="mt-3 space-y-2.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-sm leading-6 text-slate-650">
            <Check className="mt-1 size-4 shrink-0 text-teal-600" />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ProposalWorkspace() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [response, setResponse] = useState<ProposalResponse | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const request: ProposalRequest = {
      client_name: String(form.get("client_name") || "").trim(),
      company_name: optional(form.get("company_name")),
      project_summary: String(form.get("project_summary") || "").trim(),
      objectives: lines(form.get("objectives")),
      deliverables: lines(form.get("deliverables")),
      budget: optional(form.get("budget")),
      timeline: optional(form.get("timeline")),
      assumptions: lines(form.get("assumptions")),
      tone: String(form.get("tone") || "professional") as ProposalTone,
    };

    setLoading(true);
    setError("");
    setResponse(null);
    setCopied(false);
    try {
      setResponse(await generateProposal(request));
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  async function copyProposal() {
    if (!response) {
      return;
    }
    try {
      await navigator.clipboard.writeText(proposalText(response.result));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Clipboard access was blocked. Select and copy the proposal manually.");
    }
  }

  const result = response?.result;

  return (
    <>
      <PageHeader
        eyebrow="Client delivery"
        title="Generate a professional proposal"
        description="Turn a client brief into a scoped, reviewed proposal with pricing, assumptions, next steps, and a ready-to-send email."
      />

      <div className="grid items-start gap-6 xl:grid-cols-[0.82fr_1.18fr]">
        <form onSubmit={handleSubmit} className="surface p-5 sm:p-7">
          <div className="mb-6 flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-violet-50 text-violet-700">
              <FileText className="size-5" />
            </span>
            <div>
              <p className="font-bold text-slate-900">Proposal brief</p>
              <p className="text-sm text-slate-500">One item per line for list fields.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">Client name *</span>
              <input name="client_name" required minLength={2} className="field" placeholder="Maya Chen" />
            </label>
            <label>
              <span className="label">Company</span>
              <input name="company_name" className="field" placeholder="Northstar Consulting" />
            </label>
          </div>

          <label className="mt-4 block">
            <span className="label">Project summary *</span>
            <textarea
              name="project_summary"
              required
              minLength={20}
              rows={4}
              className="field resize-y"
              placeholder="Describe the project, current situation, and desired business outcome..."
            />
          </label>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">Objectives</span>
              <textarea
                name="objectives"
                rows={4}
                className="field resize-y"
                placeholder={"Improve response speed\nCreate pipeline visibility"}
              />
            </label>
            <label>
              <span className="label">Deliverables</span>
              <textarea
                name="deliverables"
                rows={4}
                className="field resize-y"
                placeholder={"CRM configuration\nEmail automation\nTeam training"}
              />
            </label>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">Budget</span>
              <input name="budget" className="field" placeholder="$12,000" />
            </label>
            <label>
              <span className="label">Timeline</span>
              <input name="timeline" className="field" placeholder="6 weeks" />
            </label>
          </div>

          <label className="mt-4 block">
            <span className="label">Assumptions</span>
            <textarea
              name="assumptions"
              rows={3}
              className="field resize-y"
              placeholder={"Client provides CRM access\nFeedback returned within two days"}
            />
          </label>

          <label className="mt-4 block">
            <span className="label">Tone</span>
            <select name="tone" defaultValue="professional" className="field">
              <option value="professional">Professional</option>
              <option value="friendly">Friendly</option>
              <option value="formal">Formal</option>
              <option value="concise">Concise</option>
            </select>
          </label>

          <div className="mt-5 space-y-4">
            {error && (
              <StatusMessage type="error" title="Proposal failed" message={error} />
            )}
            <SubmitButton loading={loading} loadingText="Crew is writing..." className="w-full">
              <Sparkles className="size-4" />
              Generate proposal
            </SubmitButton>
          </div>
        </form>

        <section className="min-w-0">
          {!result ? (
            <div className="surface muted-grid grid min-h-[720px] place-items-center p-7 text-center">
              <div className="max-w-md">
                <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-white text-violet-600 shadow-sm">
                  <FileText className="size-8" />
                </span>
                <h2 className="mt-5 text-xl font-bold text-slate-900">
                  Your proposal will appear here
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  The Proposal Agent drafts the response, while the Manager and Quality
                  Checker refine scope, consistency, and client-readiness.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <article className="surface overflow-hidden">
                <div className="flex flex-col justify-between gap-4 border-b border-slate-100 bg-slate-50/70 p-5 sm:flex-row sm:items-center sm:p-6">
                  <div>
                    <p className="text-xs font-bold tracking-[0.16em] text-teal-600 uppercase">
                      Generated proposal
                    </p>
                    <h2 className="mt-2 text-xl font-bold text-slate-900">{result.title}</h2>
                    <p className="mt-1 text-xs text-slate-400">
                      Workflow ID: {response.workflow_id}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={copyProposal}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:border-teal-300 hover:text-teal-700"
                  >
                    {copied ? (
                      <ClipboardCheck className="size-4 text-emerald-600" />
                    ) : (
                      <Clipboard className="size-4" />
                    )}
                    {copied ? "Copied" : "Copy proposal"}
                  </button>
                </div>

                <div className="space-y-8 p-5 sm:p-7">
                  <section>
                    <h3 className="text-xs font-bold tracking-[0.16em] text-slate-400 uppercase">
                      Executive summary
                    </h3>
                    <p className="mt-3 text-sm leading-7 text-slate-650">{result.executive_summary}</p>
                  </section>

                  <div className="grid gap-8 md:grid-cols-2">
                    <ProposalList title="Scope" items={result.scope} />
                    <ProposalList title="Deliverables" items={result.deliverables} />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                      <p className="text-xs font-semibold text-slate-500">Timeline</p>
                      <p className="mt-2 text-sm font-bold text-slate-900">{result.timeline}</p>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                      <p className="text-xs font-semibold text-slate-500">Pricing</p>
                      <p className="mt-2 text-sm font-bold text-slate-900">{result.pricing}</p>
                    </div>
                  </div>

                  <div className="grid gap-8 md:grid-cols-2">
                    <ProposalList title="Assumptions" items={result.assumptions} />
                    <ProposalList title="Next steps" items={result.next_steps} />
                  </div>

                  <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <Mail className="size-4 text-teal-600" />
                      Client email
                    </h3>
                    <p className="mt-3 text-sm leading-7 whitespace-pre-wrap text-slate-650">
                      {result.client_email}
                    </p>
                  </section>
                </div>
              </article>

              <div className="surface p-5 sm:p-6">
                <p className="text-base font-bold text-slate-900">Automation output</p>
                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  {[
                    [Route, "CRM stage", result.automation_output.crm_stage],
                    [
                      Send,
                      "Send to client",
                      result.automation_output.send_to_client ? "Yes" : "No",
                    ],
                    [
                      CheckCircle2,
                      "Approval required",
                      result.automation_output.approval_required ? "Yes" : "No",
                    ],
                  ].map(([Icon, label, value]) => {
                    const FieldIcon = Icon as typeof Route;
                    return (
                      <div key={String(label)} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                        <FieldIcon className="size-4 text-teal-600" />
                        <p className="mt-3 text-xs font-semibold text-slate-500">{String(label)}</p>
                        <p className="mt-1 text-sm font-bold text-slate-900">{String(value)}</p>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 rounded-xl bg-[#111827] p-4 text-white">
                  <p className="text-xs font-semibold text-teal-300">Next automation action</p>
                  <p className="mt-2 text-sm">{result.automation_output.next_action}</p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Tags className="size-4 text-slate-400" />
                  {result.automation_output.tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
