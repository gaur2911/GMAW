"use client";

import { useEffect, useRef, useState } from "react";
import { t } from "@/lib/i18n";
import { Markdown } from "@/components/Markdown";
import { Button, Spinner } from "@/components/ui";
import { DiagramById } from "@/components/diagrams";

interface Msg {
  id: string;
  role: "student" | "tutor";
  text: string;
  diagramIds: string[];
}

const STARTERS = ["tutor.starter1", "tutor.starter2", "tutor.starter3", "tutor.starter4"] as const;

/** The tutor conversation. Used in the floating sheet and on the full Tutor page. */
export function TutorChat({ unitId = null }: { unitId?: string | null }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/tutor/history")
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        setConversationId(j.conversationId ?? null);
        setMessages(j.messages ?? []);
      })
      .catch(() => {})
      .finally(() => !cancelled && setLoaded(true));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  async function send(text: string) {
    const clean = text.trim();
    if (!clean || busy) return;
    setError(null);
    setInput("");
    setBusy(true);
    setMessages((m) => [...m, { id: `local-${Date.now()}`, role: "student", text: clean, diagramIds: [] }]);
    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean, conversationId, unitId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? t("error.generic"));
        return;
      }
      setConversationId(json.conversationId);
      setMessages((m) => [...m, { id: json.messageId, role: "tutor", text: json.text, diagramIds: json.diagramIds ?? [] }]);
    } catch {
      setError(t("error.network"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-1" aria-live="polite">
        {loaded && messages.length === 0 ? (
          <div className="space-y-3">
            <p className="text-muted">{t("tutor.welcome")}</p>
            <div className="flex flex-col gap-2">
              {STARTERS.map((k) => (
                <button key={k} onClick={() => send(t(k))} className="min-h-11 rounded-xl border border-border bg-surface px-3 py-2 text-left hover:bg-surface-2">
                  {t(k)}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === "student" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[92%] rounded-2xl px-3 py-2 ${m.role === "student" ? "bg-primary text-primary-fg" : "bg-surface-2 text-text"}`}>
              {m.role === "student" ? <p className="whitespace-pre-wrap">{m.text}</p> : <Markdown>{m.text}</Markdown>}
              {m.diagramIds.length > 0 ? (
                <div className="mt-2 rounded-xl bg-surface p-2">
                  <DiagramById id={m.diagramIds[0]} />
                </div>
              ) : null}
            </div>
          </div>
        ))}
        {busy ? (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-surface-2 px-3 py-2">
              <Spinner label={t("tutor.thinking")} />
            </div>
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-danger">
            {error}
          </p>
        ) : null}
        <div ref={endRef} />
      </div>
      <form
        className="mt-2 flex gap-2 border-t border-border pt-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <label htmlFor="tutor-input" className="sr-only">
          {t("tutor.inputLabel")}
        </label>
        <input
          id="tutor-input"
          className="min-h-11 flex-1 rounded-xl border border-border bg-surface px-3 text-base"
          placeholder={t("tutor.placeholder")}
          value={input}
          maxLength={1200}
          onChange={(e) => setInput(e.target.value)}
        />
        <Button type="submit" disabled={busy || !input.trim()}>
          {t("tutor.send")}
        </Button>
      </form>
    </div>
  );
}
