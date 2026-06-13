"use client";

import {
  CheckCircle2,
  File,
  FileText,
  FolderOpen,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { errorMessage, uploadDocument } from "@/lib/api";
import type { UploadDocumentResponse } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { StatusMessage } from "@/components/ui/status-message";
import { SubmitButton } from "@/components/ui/submit-button";

const allowedExtensions = [".pdf", ".txt", ".docx"];
const maxSize = 10 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<UploadDocumentResponse | null>(null);

  function chooseFile(nextFile?: File) {
    setError("");
    setResult(null);
    if (!nextFile) {
      setFile(null);
      return;
    }
    const extension = `.${nextFile.name.split(".").pop()?.toLowerCase()}`;
    if (!allowedExtensions.includes(extension)) {
      setError("Choose a PDF, TXT, or DOCX document.");
      return;
    }
    if (nextFile.size > maxSize) {
      setError("The file must be 10 MB or smaller.");
      return;
    }
    setFile(nextFile);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError("Choose a document before uploading.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    try {
      setResult(await uploadDocument(file));
      setFile(null);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Knowledge base"
        title="Upload business documents"
        description="Add company profiles, service guides, policies, and client material to the persistent ChromaDB knowledge base."
      />

      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.7fr]">
        <form onSubmit={handleSubmit} className="surface p-5 sm:p-7">
          <div
            className={`relative grid min-h-80 place-items-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
              dragging
                ? "border-teal-400 bg-teal-50"
                : "border-slate-200 bg-slate-50/70 hover:border-slate-300"
            }`}
            onDragEnter={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={(event) => {
              event.preventDefault();
              setDragging(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              chooseFile(event.dataTransfer.files[0]);
            }}
          >
            <input
              ref={inputRef}
              type="file"
              className="sr-only"
              accept=".pdf,.txt,.docx"
              onChange={(event) => chooseFile(event.target.files?.[0])}
            />

            {file ? (
              <div className="w-full max-w-md">
                <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-white text-teal-600 shadow-sm">
                  <FileText className="size-8" />
                </span>
                <p className="mt-5 truncate text-base font-bold text-slate-900">{file.name}</p>
                <p className="mt-1 text-sm text-slate-500">{formatBytes(file.size)}</p>
                <button
                  type="button"
                  onClick={() => chooseFile()}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <X className="size-4" />
                  Remove file
                </button>
              </div>
            ) : (
              <div>
                <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-white text-teal-600 shadow-sm">
                  <UploadCloud className="size-8" />
                </span>
                <p className="mt-5 text-lg font-bold text-slate-900">
                  Drop a document here
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  or choose a file from your computer
                </p>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:border-teal-300 hover:text-teal-700"
                >
                  <FolderOpen className="size-4" />
                  Browse files
                </button>
                <p className="mt-4 text-xs text-slate-400">
                  PDF, TXT, or DOCX up to 10 MB
                </p>
              </div>
            )}
          </div>

          <div className="mt-5 space-y-4">
            {error && (
              <StatusMessage type="error" title="Upload failed" message={error} />
            )}
            {result && (
              <StatusMessage
                type="success"
                title="Document indexed"
                message={`${result.filename} was split into ${result.chunks} searchable chunk${result.chunks === 1 ? "" : "s"}.`}
              />
            )}
            <SubmitButton
              loading={loading}
              loadingText="Indexing document..."
              className="w-full sm:w-auto"
            >
              <UploadCloud className="size-4" />
              Upload and index
            </SubmitButton>
          </div>
        </form>

        <aside className="space-y-5">
          <div className="surface p-5 sm:p-6">
            <p className="text-base font-bold text-slate-900">Ingestion pipeline</p>
            <div className="mt-5 space-y-5">
              {[
                [File, "Extract", "Read text from PDF, TXT, or DOCX"],
                [ShieldCheck, "Chunk", "Prepare overlapping retrieval segments"],
                [CheckCircle2, "Index", "Store embeddings in ChromaDB"],
              ].map(([Icon, title, description], index) => {
                const StepIcon = Icon as typeof File;
                return (
                  <div key={String(title)} className="flex gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600">
                      <StepIcon className="size-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        {index + 1}. {String(title)}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {String(description)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-[#111827] p-5 text-white sm:p-6">
            <p className="text-sm font-bold">Good knowledge base material</p>
            <ul className="mt-4 space-y-2 text-xs leading-5 text-slate-300">
              <li>Service catalogs and pricing guidance</li>
              <li>Company policies and operating procedures</li>
              <li>Client briefs, FAQs, and sales enablement</li>
              <li>Brand voice and proposal reference material</li>
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}

