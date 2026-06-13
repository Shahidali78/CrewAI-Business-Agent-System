import type { Metadata } from "next";
import { LeadQualificationWorkspace } from "@/components/leads/lead-qualification-workspace";

export const metadata: Metadata = {
  title: "Lead Qualification",
};

export default function LeadQualificationPage() {
  return <LeadQualificationWorkspace />;
}

