import type { Metadata } from "next";
import { ProposalWorkspace } from "@/components/proposals/proposal-workspace";

export const metadata: Metadata = {
  title: "Proposal Generator",
};

export default function ProposalGeneratorPage() {
  return <ProposalWorkspace />;
}

