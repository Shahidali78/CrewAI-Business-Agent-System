"use client";

import {
  Bot,
  FileSearch,
  LoaderCircle,
  MessageSquareText,
  Send,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { errorMessage, sendChat } from "@/lib/api";
import type { SourceReference } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { StatusMessage } from "@/components/ui/status-message";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceReference[];
};

const suggestions = [
  "What services does the business provide?",
  "Summarize the pricing and engagement process.",
  "What work is explicitly excluded?",
];

export function ChatWorkspace() {
  const [message, setMessage] = useState("");
  const [topK, setTopK] = useState(5);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submitQuestion(question: string) {
    const trimmed = question.trim();
    if (trimmed.length < 2 || loading) {
      return;
    }

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
    };
    setMessages((current) => [...current, userMessage]);
    setMessage("");
    setLoading(true);
    setError("");

    try {
      const response = await sendChat({ message: trimmed, top_k: topK });
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: response.answer,
          sources: response.sources,
        },
      ]);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="RAG assistant"
        title="Chat with your documents"
        description="Ask business questions and receive answers grounded in the most relevant ChromaDB document chunks."
        action={
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600">
            <FileSearch className="size-4 text-teal-600" />
            Source-aware responses
          </div>
        }
      />

      <div className="surface flex min-h-[680px] flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-teal-50 text-teal-700">
              <Bot className="size-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">RAG Research Agent</p>
              <p className="text-xs text-slate-500">Grounded in uploaded knowledge</p>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            Sources
            <select
              value={topK}
              onChange={(event) => setTopK(Number(event.target.value))}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-700 outline-none"
            >
              {[3, 5, 7, 10].map((value) => (
                <option key={value} value={value}>
                  Top {value}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto bg-slate-50/60 p-4 sm:p-6">
          {messages.length === 0 && (
            <div className="mx-auto flex min-h-[420px] max-w-xl flex-col items-center justify-center text-center">
              <span className="grid size-16 place-items-center rounded-2xl bg-white text-teal-600 shadow-sm">
                <Sparkles className="size-8" />
              </span>
              <h2 className="mt-5 text-xl font-bold text-slate-900">
                Explore your business knowledge
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Questions are answered from retrieved document evidence. Upload a
                document first for the best results.
              </p>
              <div className="mt-6 grid w-full gap-2">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => submitQuestion(suggestion)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm text-slate-600 transition hover:border-teal-300 hover:text-teal-700"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((item) => (
            <div
              key={item.id}
              className={`flex gap-3 ${item.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {item.role === "assistant" && (
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#111827] text-teal-300">
                  <Bot className="size-4" />
                </span>
              )}
              <div
                className={`max-w-3xl ${
                  item.role === "user"
                    ? "rounded-2xl rounded-tr-sm bg-teal-500 px-4 py-3 text-slate-950"
                    : "space-y-3"
                }`}
              >
                {item.role === "assistant" ? (
                  <>
                    <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-4 text-sm leading-7 whitespace-pre-wrap text-slate-700 shadow-sm">
                      {item.content}
                    </div>
                    {!!item.sources?.length && (
                      <div>
                        <p className="mb-2 text-xs font-bold tracking-wide text-slate-400 uppercase">
                          Document sources
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {item.sources.map((source, index) => (
                            <span
                              key={`${source.filename}-${source.chunk_index}-${index}`}
                              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600"
                            >
                              <FileSearch className="size-3.5 text-teal-600" />
                              {source.filename}
                              <span className="text-slate-400">
                                #{source.chunk_index + 1} /{" "}
                                {Math.round(source.relevance * 100)}%
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm leading-6">{item.content}</p>
                )}
              </div>
              {item.role === "user" && (
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-slate-200 text-slate-600">
                  <UserRound className="size-4" />
                </span>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-3 text-sm text-slate-500">
              <span className="grid size-9 place-items-center rounded-xl bg-[#111827] text-teal-300">
                <Bot className="size-4" />
              </span>
              <span className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
                <LoaderCircle className="size-4 animate-spin text-teal-600" />
                Researching documents and reviewing the answer...
              </span>
            </div>
          )}

          {error && (
            <StatusMessage type="error" title="Chat request failed" message={error} />
          )}
        </div>

        <form
          className="border-t border-slate-100 bg-white p-4 sm:p-5"
          onSubmit={(event) => {
            event.preventDefault();
            submitQuestion(message);
          }}
        >
          <div className="flex items-end gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-2 focus-within:border-teal-400 focus-within:ring-3 focus-within:ring-teal-500/10">
            <MessageSquareText className="mb-2.5 ml-2 size-5 shrink-0 text-slate-400" />
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  submitQuestion(message);
                }
              }}
              rows={2}
              maxLength={4000}
              placeholder="Ask a question about your uploaded documents..."
              className="max-h-36 min-h-12 flex-1 resize-none bg-transparent px-1 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={loading || message.trim().length < 2}
              aria-label="Send message"
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#111827] text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send className="size-4" />
            </button>
          </div>
          <p className="mt-2 text-center text-[0.68rem] text-slate-400">
            Answers are generated by AI. Verify important business decisions.
          </p>
        </form>
      </div>
    </>
  );
}
