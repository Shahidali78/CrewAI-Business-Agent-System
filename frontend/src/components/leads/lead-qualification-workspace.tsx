"use client";

import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Check,
  Clock3,
  Mail,
  Route,
  Tags,
  TriangleAlert,
  UserRound,
  UsersRound,
} from "lucide-react";
import { useState } from "react";
import { errorMessage, qualifyLead } from "@/lib/api";
import type {
  LeadQualificationRequest,
  LeadQualificationResponse,
} from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { StatusMessage } from "@/components/ui/status-message";
import { SubmitButton } from "@/components/ui/submit-button";

function optional(value: FormDataEntryValue | null): string | undefined {
  const text = String(value || "").trim();
  return text || undefined;
}

const statusStyles = {
  hot: "bg-rose-50 text-rose-700 border-rose-200",
  warm: "bg-amber-50 text-amber-700 border-amber-200",
  cold: "bg-sky-50 text-sky-700 border-sky-200",
  disqualified: "bg-slate-100 text-slate-600 border-slate-200",
};

export function LeadQualificationWorkspace() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [response, setResponse] = useState<LeadQualificationResponse | null>(null);
  const [submittedLead, setSubmittedLead] =
    useState<LeadQualificationRequest | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const request: LeadQualificationRequest = {
      contact_name: String(form.get("contact_name") || "").trim(),
      email: optional(form.get("email")),
      company_name: optional(form.get("company_name")),
      business_type: optional(form.get("business_type")),
      need: String(form.get("need") || "").trim(),
      budget: optional(form.get("budget")),
      timeline: optional(form.get("timeline")),
      decision_authority: optional(form.get("decision_authority")),
      notes: optional(form.get("notes")),
    };

    setLoading(true);
    setError("");
    setResponse(null);
    setSubmittedLead(request);
    try {
      setResponse(await qualifyLead(request));
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  const result = response?.result;

  return (
    <>
      <PageHeader
        eyebrow="Sales intelligence"
        title="Qualify a customer lead"
        description="Turn an inbound inquiry into a consistent score, fit analysis, recommended action, and automation-ready CRM routing."
      />

      <div className="grid items-start gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <form onSubmit={handleSubmit} className="surface p-5 sm:p-7">
          <div className="mb-6 flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-amber-50 text-amber-700">
              <UsersRound className="size-5" />
            </span>
            <div>
              <p className="font-bold text-slate-900">Lead profile</p>
              <p className="text-sm text-slate-500">Fields marked required drive the score.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">Contact name *</span>
              <input name="contact_name" required minLength={2} className="field" placeholder="Maya Chen" />
            </label>
            <label>
              <span className="label">Email</span>
              <input name="email" type="email" className="field" placeholder="maya@company.com" />
            </label>
            <label>
              <span className="label">Company</span>
              <input name="company_name" className="field" placeholder="Northstar Consulting" />
            </label>
            <label>
              <span className="label">Business type</span>
              <input name="business_type" className="field" placeholder="B2B consulting" />
            </label>
          </div>

          <label className="mt-4 block">
            <span className="label">Business need *</span>
            <textarea
              name="need"
              required
              minLength={10}
              rows={4}
              className="field resize-y"
              placeholder="Describe the problem, desired outcome, and current process..."
            />
          </label>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">Budget</span>
              <input name="budget" className="field" placeholder="$8,000 - $15,000" />
            </label>
            <label>
              <span className="label">Timeline</span>
              <input name="timeline" className="field" placeholder="Start within 30 days" />
            </label>
          </div>

          <label className="mt-4 block">
            <span className="label">Decision authority</span>
            <input
              name="decision_authority"
              className="field"
              placeholder="Founder and final decision maker"
            />
          </label>

          <label className="mt-4 block">
            <span className="label">Additional notes</span>
            <textarea
              name="notes"
              rows={3}
              className="field resize-y"
              placeholder="Current tools, team size, previous conversations..."
            />
          </label>

          <div className="mt-5 space-y-4">
            {error && (
              <StatusMessage type="error" title="Qualification failed" message={error} />
            )}
            <SubmitButton loading={loading} loadingText="Crew is qualifying..." className="w-full">
              Qualify lead
              <ArrowRight className="size-4" />
            </SubmitButton>
          </div>
        </form>

        <section className="min-w-0">
          {!result ? (
            <div className="surface muted-grid grid min-h-[650px] place-items-center p-7 text-center">
              <div className="max-w-md">
                <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-white text-amber-600 shadow-sm">
                  <BriefcaseBusiness className="size-8" />
                </span>
                <h2 className="mt-5 text-xl font-bold text-slate-900">
                  Qualification results appear here
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  The Lead Qualification Agent scores the opportunity, then the Manager
                  and Quality Checker validate the routing decision.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="surface p-5 sm:p-7">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                  <div
                    className="grid size-32 shrink-0 place-items-center rounded-full p-2"
                    style={{
                      background: `conic-gradient(#14b8a6 ${result.score * 3.6}deg, #e2e8f0 0deg)`,
                    }}
                  >
                    <div className="grid size-full place-items-center rounded-full bg-white">
                      <div className="text-center">
                        <p className="text-3xl font-bold text-slate-900">{result.score}</p>
                        <p className="text-[0.65rem] font-bold tracking-wide text-slate-400 uppercase">
                          Lead score
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold uppercase ${statusStyles[result.status]}`}>
                      {result.status}
                    </span>
                    <h2 className="mt-3 text-xl font-bold text-slate-900">
                      {submittedLead?.company_name || submittedLead?.contact_name}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{result.summary}</p>
                    <p className="mt-3 text-xs text-slate-400">
                      Workflow ID: {response.workflow_id}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div className="surface p-5">
                  <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <BadgeCheck className="size-4 text-emerald-600" />
                    Qualification strengths
                  </p>
                  <ul className="mt-4 space-y-3">
                    {result.strengths.map((item) => (
                      <li key={item} className="flex gap-2 text-sm leading-5 text-slate-600">
                        <Check className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="surface p-5">
                  <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <TriangleAlert className="size-4 text-amber-600" />
                    Risks and gaps
                  </p>
                  {result.risks.length ? (
                    <ul className="mt-4 space-y-3">
                      {result.risks.map((item) => (
                        <li key={item} className="flex gap-2 text-sm leading-5 text-slate-600">
                          <span className="mt-2 size-1.5 shrink-0 rounded-full bg-amber-500" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-sm text-slate-500">No material risks identified.</p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-[#111827] p-5 text-white sm:p-6">
                <p className="text-xs font-bold tracking-[0.16em] text-teal-300 uppercase">
                  Recommended next action
                </p>
                <p className="mt-3 text-lg font-semibold leading-7">{result.recommended_action}</p>
              </div>

              <div className="surface p-5 sm:p-6">
                <p className="text-base font-bold text-slate-900">Extracted automation fields</p>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {[
                    [Route, "Route to", result.automation_output.route_to],
                    [BadgeCheck, "Priority", result.automation_output.priority],
                    [Clock3, "Follow-up timing", result.automation_output.follow_up_timing],
                    [
                      UserRound,
                      "Create CRM record",
                      result.automation_output.create_crm_record ? "Yes" : "No",
                    ],
                  ].map(([Icon, label, value]) => {
                    const FieldIcon = Icon as typeof Route;
                    return (
                      <div key={String(label)} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                        <p className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                          <FieldIcon className="size-4 text-teal-600" />
                          {String(label)}
                        </p>
                        <p className="mt-2 text-sm font-bold capitalize text-slate-900">{String(value)}</p>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                    <Mail className="size-4 text-teal-600" />
                    Follow-up action
                  </p>
                  <p className="mt-2 text-sm text-slate-700">{result.automation_output.follow_up_action}</p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Tags className="size-4 text-slate-400" />
                  {result.automation_output.tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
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

