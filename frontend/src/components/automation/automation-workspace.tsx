"use client";

import {
  CheckCircle2,
  CircleDot,
  DatabaseZap,
  PlugZap,
  RotateCw,
  Save,
  Send,
  Settings2,
  Webhook,
} from "lucide-react";
import { useEffect, useState } from "react";
import { API_BASE_URL, errorMessage, getHealth } from "@/lib/api";
import type { HealthResponse } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { StatusMessage } from "@/components/ui/status-message";

type AutomationPreferences = {
  webhook_url: string;
  hot_lead_threshold: number;
  default_lead_route: string;
  proposal_approval: string;
  create_crm_record: boolean;
  draft_follow_up: boolean;
  send_proposal: boolean;
};

const defaultPreferences: AutomationPreferences = {
  webhook_url: "",
  hot_lead_threshold: 80,
  default_lead_route: "sales",
  proposal_approval: "required",
  create_crm_record: true,
  draft_follow_up: true,
  send_proposal: false,
};

export function AutomationWorkspace() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [checking, setChecking] = useState(false);
  const [connectionError, setConnectionError] = useState("");
  const [saved, setSaved] = useState(false);
  const [preferences, setPreferences] =
    useState<AutomationPreferences>(defaultPreferences);

  useEffect(() => {
    const restorePreferences = window.setTimeout(() => {
      try {
        const stored = localStorage.getItem("crewai-automation-preferences");
        if (stored) {
          setPreferences({
            ...defaultPreferences,
            ...(JSON.parse(stored) as Partial<AutomationPreferences>),
          });
        }
      } catch {
        localStorage.removeItem("crewai-automation-preferences");
      }
    }, 0);
    return () => window.clearTimeout(restorePreferences);
  }, []);

  async function testConnection() {
    setChecking(true);
    setConnectionError("");
    try {
      setHealth(await getHealth());
    } catch (caught) {
      setHealth(null);
      setConnectionError(errorMessage(caught));
    } finally {
      setChecking(false);
    }
  }

  function savePreferences(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    localStorage.setItem(
      "crewai-automation-preferences",
      JSON.stringify(preferences),
    );
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  }

  return (
    <>
      <PageHeader
        eyebrow="Integrations"
        title="Automation settings"
        description="Configure frontend workflow preferences and inspect the structured fields ready for CRM, webhook, or no-code automation."
      />

      <div className="grid items-start gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <section className="space-y-6">
          <div className="surface p-5 sm:p-7">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-teal-50 text-teal-700">
                <PlugZap className="size-5" />
              </span>
              <div>
                <p className="font-bold text-slate-900">Backend connection</p>
                <p className="text-sm text-slate-500">FastAPI service used by this browser.</p>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-xs font-semibold text-slate-500">API base URL</p>
              <code className="mt-2 block overflow-x-auto text-sm font-semibold text-slate-800">
                {API_BASE_URL}
              </code>
            </div>

            <button
              type="button"
              onClick={testConnection}
              disabled={checking}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#111827] px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
            >
              <RotateCw className={`size-4 ${checking ? "animate-spin" : ""}`} />
              {checking ? "Testing..." : "Test connection"}
            </button>

            <div className="mt-4 space-y-3">
              {health && (
                <StatusMessage
                  type="success"
                  title="Backend connected"
                  message={`${health.app} v${health.version} is healthy with ${health.vector_documents} indexed chunk${health.vector_documents === 1 ? "" : "s"}.`}
                />
              )}
              {connectionError && (
                <StatusMessage
                  type="error"
                  title="Connection failed"
                  message={connectionError}
                />
              )}
            </div>
          </div>

          <div className="surface p-5 sm:p-7">
            <p className="flex items-center gap-2 text-base font-bold text-slate-900">
              <DatabaseZap className="size-5 text-teal-600" />
              Available structured outputs
            </p>
            <div className="mt-5 space-y-4">
              {[
                ["Lead routing", "score, status, priority, route_to, follow_up_action"],
                ["CRM actions", "create_crm_record, tags, follow_up_timing"],
                ["Proposal workflow", "crm_stage, approval_required, next_action"],
                ["Client delivery", "send_to_client, client_email, proposal sections"],
              ].map(([title, fields]) => (
                <div key={title} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-800">{title}</p>
                  <code className="mt-2 block break-words text-xs leading-5 text-slate-500">
                    {fields}
                  </code>
                </div>
              ))}
            </div>
          </div>
        </section>

        <form onSubmit={savePreferences} className="surface p-5 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-violet-50 text-violet-700">
              <Settings2 className="size-5" />
            </span>
            <div>
              <p className="font-bold text-slate-900">Workflow preferences</p>
              <p className="text-sm text-slate-500">Saved locally in this browser.</p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <label>
              <span className="label">Webhook destination</span>
              <div className="relative">
                <Webhook className="pointer-events-none absolute top-3.5 left-3 size-4 text-slate-400" />
                <input
                  name="webhook_url"
                  type="url"
                  className="field pl-10"
                  placeholder="https://hooks.example.com/crewai"
                  value={preferences.webhook_url}
                  onChange={(event) =>
                    setPreferences((current) => ({
                      ...current,
                      webhook_url: event.target.value,
                    }))
                  }
                />
              </div>
              <span className="mt-2 block text-xs leading-5 text-slate-400">
                Stored as a workspace preference. No external request is sent from
                this screen.
              </span>
            </label>

            <label>
              <span className="label">Hot lead threshold</span>
              <input
                name="hot_lead_threshold"
                type="number"
                min={0}
                max={100}
                value={preferences.hot_lead_threshold}
                onChange={(event) =>
                  setPreferences((current) => ({
                    ...current,
                    hot_lead_threshold: Number(event.target.value),
                  }))
                }
                className="field"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className="label">Default lead route</span>
                <select
                  name="default_lead_route"
                  className="field"
                  value={preferences.default_lead_route}
                  onChange={(event) =>
                    setPreferences((current) => ({
                      ...current,
                      default_lead_route: event.target.value,
                    }))
                  }
                >
                  <option value="sales">Sales team</option>
                  <option value="founder">Founder review</option>
                  <option value="nurture">Nurture sequence</option>
                  <option value="archive">Archive</option>
                </select>
              </label>
              <label>
                <span className="label">Proposal approval</span>
                <select
                  name="proposal_approval"
                  className="field"
                  value={preferences.proposal_approval}
                  onChange={(event) =>
                    setPreferences((current) => ({
                      ...current,
                      proposal_approval: event.target.value,
                    }))
                  }
                >
                  <option value="required">Always required</option>
                  <option value="high_value">High value only</option>
                  <option value="disabled">Not required</option>
                </select>
              </label>
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
              {[
                [
                  "create_crm_record",
                  "Create CRM records",
                  "Prepare qualified leads for CRM insertion.",
                  true,
                ],
                [
                  "draft_follow_up",
                  "Draft follow-up actions",
                  "Keep the agent-recommended follow-up in automation output.",
                  true,
                ],
                [
                  "send_proposal",
                  "Allow proposal sending",
                  "Mark approved proposals as eligible for delivery.",
                  false,
                ],
              ].map(([name, title, description]) => (
                <label
                  key={String(name)}
                  className="flex items-start justify-between gap-4 rounded-xl bg-white p-4"
                >
                  <span>
                    <span className="block text-sm font-semibold text-slate-800">
                      {String(title)}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                      {String(description)}
                    </span>
                  </span>
                  <input
                    name={String(name)}
                    type="checkbox"
                    checked={Boolean(
                      preferences[name as keyof AutomationPreferences],
                    )}
                    onChange={(event) =>
                      setPreferences((current) => ({
                        ...current,
                        [String(name)]: event.target.checked,
                      }))
                    }
                    className="mt-1 size-4 accent-teal-600"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#111827] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
            >
              <Save className="size-4" />
              Save preferences
            </button>
            {saved && (
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
                <CheckCircle2 className="size-4" />
                Saved locally
              </span>
            )}
          </div>
        </form>
      </div>

      <section className="mt-6 rounded-2xl bg-[#111827] p-5 text-white sm:p-7">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            [CircleDot, "1. Agent output", "CrewAI returns strict Pydantic data."],
            [DatabaseZap, "2. Mapping", "Fields map cleanly to CRM and no-code tools."],
            [Send, "3. Action", "A future worker can execute approved side effects."],
          ].map(([Icon, title, description]) => {
            const StepIcon = Icon as typeof CircleDot;
            return (
              <div key={String(title)} className="flex gap-3">
                <StepIcon className="mt-0.5 size-5 shrink-0 text-teal-300" />
                <div>
                  <p className="text-sm font-bold">{String(title)}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-400">{String(description)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
