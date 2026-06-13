import type { Metadata } from "next";
import { UploadWorkspace } from "@/components/documents/upload-workspace";

export const metadata: Metadata = {
  title: "Upload Documents",
};

export default function UploadDocumentsPage() {
  return <UploadWorkspace />;
}

