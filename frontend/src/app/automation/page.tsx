import type { Metadata } from "next";
import { AutomationWorkspace } from "@/components/automation/automation-workspace";

export const metadata: Metadata = {
  title: "Automation Settings",
};

export default function AutomationSettingsPage() {
  return <AutomationWorkspace />;
}

