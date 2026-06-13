export type HealthResponse = {
  status: "ok";
  app: string;
  version: string;
  environment: string;
  vector_documents: number;
};

export type UploadDocumentResponse = {
  document_id: string;
  filename: string;
  chunks: number;
  message: string;
};

export type SourceReference = {
  filename: string;
  chunk_index: number;
  relevance: number;
};

export type ChatRequest = {
  message: string;
  top_k?: number;
};

export type ChatResponse = {
  answer: string;
  sources: SourceReference[];
};

export type LeadQualificationRequest = {
  contact_name: string;
  email?: string;
  company_name?: string;
  business_type?: string;
  need: string;
  budget?: string;
  timeline?: string;
  decision_authority?: string;
  notes?: string;
};

export type LeadAutomationOutput = {
  route_to: string;
  priority: "high" | "medium" | "low";
  create_crm_record: boolean;
  follow_up_action: string;
  follow_up_timing: string;
  tags: string[];
};

export type LeadQualificationResult = {
  score: number;
  status: "hot" | "warm" | "cold" | "disqualified";
  summary: string;
  strengths: string[];
  risks: string[];
  recommended_action: string;
  automation_output: LeadAutomationOutput;
};

export type LeadQualificationResponse = {
  workflow_id: string;
  result: LeadQualificationResult;
};

export type ProposalTone = "professional" | "friendly" | "formal" | "concise";

export type ProposalRequest = {
  client_name: string;
  company_name?: string;
  project_summary: string;
  objectives: string[];
  deliverables: string[];
  budget?: string;
  timeline?: string;
  assumptions: string[];
  tone: ProposalTone;
};

export type ProposalAutomationOutput = {
  crm_stage: string;
  send_to_client: boolean;
  approval_required: boolean;
  next_action: string;
  tags: string[];
};

export type ProposalResult = {
  title: string;
  executive_summary: string;
  scope: string[];
  deliverables: string[];
  timeline: string;
  pricing: string;
  assumptions: string[];
  next_steps: string[];
  client_email: string;
  automation_output: ProposalAutomationOutput;
};

export type ProposalResponse = {
  workflow_id: string;
  result: ProposalResult;
};
