"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { t } from "@/lib/i18n";
import { createBrowser } from "@/lib/supabase/browser";
import { Alert, Button, Card, Field, Pill, ProgressBar, Spinner, inputClass } from "@/components/ui";

interface Doc {
  id: string;
  title: string;
  original_filename: string;
  status: "queued" | "extracting" | "chunking" | "embedding" | "ready" | "failed";
  status_detail: string | null;
  tags: string[];
  scope_notes: string | null;
  visibility: "students" | "hidden";
  redact_credentials: boolean;
  redaction_count: number;
  page_count: number | null;
  chunk_count: number;
  size_bytes: number | null;
  uploaded_at: string;
  is_core: boolean;
  addon_status: "generating" | "ready" | "skipped" | "failed" | null;
  addon_note: string | null;
}

interface Overview {
  documents: Doc[];
  totals: { documents: number; chunks: number; lastUpdated: string | null };
  jobs: { id: string; type: string; status: string; progress: number; message: string | null; error: string | null; document_id: string | null }[];
  course: {
    active: { version: number; finished_at: string | null; notes: string | null } | null;
    latest: { version: number; status: string } | null;
    generating: { progress: number; message: string | null; status: string } | null;
  };
}

interface UploadState {
  name: string;
  percent: number;
  error?: string;
}

const ADDON_TONE: Record<string, "neutral" | "info" | "success" | "danger" | "warn"> = { pending: "neutral", generating: "info", ready: "success", skipped: "warn", failed: "danger" };

const STATUS_TONE: Record<Doc["status"], "neutral" | "info" | "success" | "danger"> = {
  queued: "neutral",
  extracting: "info",
  chunking: "info",
  embedding: "info",
  ready: "success",
  failed: "danger",
};

const SUGGESTED_TAGS = ["machine", "GMAW theory", "safety"];

function formatSize(n: number | null) {
  if (!n) return "";
  return n > 1_048_576 ? `${(n / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

export function KbManager() {
  const [data, setData] = useState<Overview | null>(null);
  const [uploads, setUploads] = useState<UploadState[]>([]);
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const [editing, setEditing] = useState<Doc | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<string | null>(null);
  const ticking = useRef(false);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/teacher/kb", { cache: "no-store" });
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Poll while work is in progress, and nudge the worker if jobs are waiting.
  const busy = !!data && (data.documents.some((d) => !["ready", "failed"].includes(d.status)) || !!data.course.generating);
  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(async () => {
      await refresh();
      if (!ticking.current) {
        ticking.current = true;
        fetch("/api/worker/tick", { method: "POST" })
          .catch(() => {})
          .finally(() => (ticking.current = false));
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [busy, refresh]);

  async function uploadFiles(files: File[], replaceId?: string) {
    if (files.length === 0) return;
    setMessage(null);
    setUploads(files.map((f) => ({ name: f.name, percent: 0 })));
    const signRes = await fetch("/api/teacher/kb/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ files: files.map((f) => ({ name: f.name, size: f.size })) }),
    });
    const sign = await signRes.json();
    if (!signRes.ok) {
      setUploads([]);
      return setMessage({ tone: "danger", text: sign.error ?? t("error.generic") });
    }
    const supabase = createBrowser();
    const items: { path: string; name: string; size: number; mime: string | null; replaceId?: string }[] = [];
    for (const [i, f] of files.entries()) {
      const target = sign.uploads[i] as { path: string; token: string };
      const { error } = await supabase.storage.from("kb-documents").uploadToSignedUrl(target.path, target.token, f, { contentType: f.type || undefined });
      setUploads((u) => u.map((x, k) => (k === i ? { ...x, percent: 100, error: error?.message } : x)));
      if (!error) items.push({ path: target.path, name: f.name, size: f.size, mime: f.type || null, replaceId });
    }
    if (items.length > 0) {
      const res = await fetch("/api/teacher/kb/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const json = await res.json();
      if (!res.ok) setMessage({ tone: "danger", text: json.error ?? t("error.generic") });
      else setMessage({ tone: "success", text: t("kb.uploaded", { n: items.length }) });
    }
    setUploads([]);
    refresh();
  }

  async function act(id: string, body: Record<string, unknown>) {
    const res = await fetch(`/api/teacher/kb/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) setMessage({ tone: "danger", text: (await res.json()).error ?? t("error.generic") });
    refresh();
  }

  async function remove(d: Doc) {
    if (!confirm(t("kb.confirmDelete", { title: d.title }))) return;
    const res = await fetch(`/api/teacher/kb/${d.id}`, { method: "DELETE" });
    if (!res.ok) setMessage({ tone: "danger", text: (await res.json()).error ?? t("error.generic") });
    refresh();
  }

  async function rerunCourse() {
    const res = await fetch("/api/teacher/course", { method: "POST" });
    setMessage(res.ok ? { tone: "success", text: t("kb.courseQueued") } : { tone: "danger", text: t("error.generic") });
    refresh();
  }

  if (!data) return <Spinner label={t("common.loading")} />;

  const course = data.course;
  return (
    <div className="space-y-6">
      {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}

      <div className="grid grid-cols-3 gap-3">
        <Card>
          <p className="text-sm text-muted">{t("kb.stat.documents")}</p>
          <p className="text-2xl font-bold">{data.totals.documents}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">{t("kb.stat.chunks")}</p>
          <p className="text-2xl font-bold">{data.totals.chunks}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">{t("kb.stat.updated")}</p>
          <p className="text-base font-semibold">{data.totals.lastUpdated ? new Date(data.totals.lastUpdated).toLocaleString("en-IN") : "-"}</p>
        </Card>
      </div>

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{t("kb.course.title")}</h2>
            <p className="text-muted">
              {course.generating
                ? t("kb.course.generating", { percent: course.generating.progress })
                : course.active
                  ? t("kb.course.ready", { version: course.active.version })
                  : course.latest?.status === "failed"
                    ? t("kb.course.failed")
                    : t("kb.course.none")}
            </p>
          </div>
          <div className="flex gap-2">
            <a href="/teacher/course" className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 font-semibold hover:bg-surface-2">
              {t("kb.course.preview")}
            </a>
            <Button variant="secondary" onClick={rerunCourse} disabled={!!course.generating}>
              {t("kb.course.rerun")}
            </Button>
          </div>
        </div>
        {course.generating ? (
          <>
            <ProgressBar percent={course.generating.progress} label={t("kb.course.title")} />
            <p className="text-sm text-muted">{course.generating.message}</p>
          </>
        ) : null}
        {course.active?.notes ? <Alert tone="warn">{course.active.notes}</Alert> : null}
        {!course.generating && data.jobs.find((j) => j.type === "generate_course" && j.status === "failed")?.error ? (
          <Alert tone="danger">{data.jobs.find((j) => j.type === "generate_course" && j.status === "failed")!.error}</Alert>
        ) : null}
      </Card>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          uploadFiles(Array.from(e.dataTransfer.files));
        }}
        className={`rounded-2xl border-2 border-dashed p-6 text-center ${dragging ? "border-primary bg-primary-soft" : "border-border"}`}
      >
        <p className="text-lg font-semibold">{t("kb.drop")}</p>
        <p className="mt-1 text-sm text-muted">{t("kb.dropHint")}</p>
        <div className="mt-3 flex justify-center">
          <Button onClick={() => fileInput.current?.click()}>{t("kb.choose")}</Button>
        </div>
        <input
          ref={fileInput}
          type="file"
          multiple
          accept=".pdf,.docx,.pptx,.txt,.md"
          className="hidden"
          onChange={(e) => {
            uploadFiles(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        <input
          ref={replaceInput}
          type="file"
          accept=".pdf,.docx,.pptx,.txt,.md"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f && replaceTarget.current) uploadFiles([f], replaceTarget.current);
            e.target.value = "";
          }}
        />
        {uploads.length > 0 ? (
          <ul className="mt-4 space-y-2 text-left">
            {uploads.map((u) => (
              <li key={u.name}>
                <div className="flex justify-between text-sm">
                  <span className="truncate">{u.name}</span>
                  <span>{u.error ? t("kb.uploadFailed") : u.percent === 100 ? t("kb.uploadDone") : t("kb.uploading")}</span>
                </div>
                <ProgressBar percent={u.percent} label={u.name} />
                {u.error ? <p className="text-sm text-danger">{u.error}</p> : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="space-y-3">
        {data.documents.length === 0 ? <p className="text-center text-muted">{t("kb.empty")}</p> : null}
        {data.documents.map((d) => {
          const job = data.jobs.find((j) => j.document_id === d.id && j.status === "failed");
          return (
            <Card key={d.id} className="space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate text-lg font-semibold">{d.title}</h3>
                  <p className="truncate text-sm text-muted">
                    {d.original_filename} {formatSize(d.size_bytes) ? `· ${formatSize(d.size_bytes)}` : ""} {d.page_count ? `· ${d.page_count} pages` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone={STATUS_TONE[d.status]}>{t(`kb.status.${d.status}`)}</Pill>
                  {d.visibility === "hidden" ? <Pill tone="warn">{t("kb.hidden")}</Pill> : null}
                  {d.is_core ? <Pill tone="info">{t("kb.core")}</Pill> : d.status === "ready" ? <Pill tone={ADDON_TONE[d.addon_status ?? "pending"]}>{t(`kb.addon.${d.addon_status ?? "pending"}`)}</Pill> : null}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-sm text-muted">
                <span>{t("kb.chunksN", { n: d.chunk_count })}</span>
                {d.redact_credentials ? <span>{t("kb.redactedN", { n: d.redaction_count })}</span> : <span>{t("kb.redactOff")}</span>}
                {d.tags.map((tag) => (
                  <Pill key={tag}>{tag}</Pill>
                ))}
              </div>
              {d.is_core ? <p className="text-sm text-muted">{t("kb.coreNote")}</p> : null}
              {!d.is_core && d.addon_note ? <Alert tone={d.addon_status === "failed" ? "danger" : "warn"}>{d.addon_note}</Alert> : null}
              {d.status_detail ? <Alert tone={d.status === "failed" ? "danger" : "warn"}>{d.status_detail}</Alert> : null}
              {job?.error && !d.status_detail ? <Alert tone="danger">{job.error}</Alert> : null}
              <div className="flex flex-wrap gap-2">
                {d.status === "failed" ? <Button onClick={() => act(d.id, { action: "retry" })}>{t("kb.retry")}</Button> : null}
                <Button variant="secondary" onClick={() => setEditing(d)}>
                  {t("kb.settings")}
                </Button>
                {d.is_core ? null : (
                  <>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        replaceTarget.current = d.id;
                        replaceInput.current?.click();
                      }}
                    >
                      {t("kb.replace")}
                    </Button>
                    <Button variant="ghost" onClick={() => remove(d)}>
                      {t("kb.delete")}
                    </Button>
                  </>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {editing ? (
        <SettingsDialog
          doc={editing}
          onClose={() => setEditing(null)}
          onSave={async (patch, reprocess) => {
            await act(editing.id, { ...patch, ...(reprocess ? { action: "reprocess" } : {}) });
            setEditing(null);
          }}
        />
      ) : null}
    </div>
  );
}

function SettingsDialog({
  doc,
  onClose,
  onSave,
}: {
  doc: Doc;
  onClose: () => void;
  onSave: (patch: Record<string, unknown>, reprocess: boolean) => Promise<void>;
}) {
  const [title, setTitle] = useState(doc.title);
  const [tags, setTags] = useState(doc.tags.join(", "));
  const [scope, setScope] = useState(doc.scope_notes ?? "");
  const [visibility, setVisibility] = useState(doc.visibility);
  const [redact, setRedact] = useState(doc.redact_credentials);
  const [busy, setBusy] = useState(false);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={t("kb.settings")} className="max-h-[90dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-3xl bg-bg p-5 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-bold">{t("kb.settings")}</h2>
        <Field label={t("kb.field.title")} htmlFor="kb-title">
          <input id="kb-title" className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label={t("kb.field.tags")} htmlFor="kb-tags" hint={`${t("kb.field.tagsHint")} ${SUGGESTED_TAGS.join(", ")}`}>
          <input id="kb-tags" className={inputClass} value={tags} onChange={(e) => setTags(e.target.value)} />
        </Field>
        <Field label={t("kb.field.scope")} htmlFor="kb-scope" hint={t("kb.field.scopeHint")}>
          <textarea id="kb-scope" className={`${inputClass} min-h-24`} value={scope} onChange={(e) => setScope(e.target.value)} />
        </Field>
        <Field label={t("kb.field.visibility")} htmlFor="kb-vis">
          <select id="kb-vis" className={inputClass} value={visibility} onChange={(e) => setVisibility(e.target.value as "students" | "hidden")}>
            <option value="students">{t("kb.vis.students")}</option>
            <option value="hidden">{t("kb.vis.hidden")}</option>
          </select>
        </Field>
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 h-6 w-6 shrink-0" checked={redact} onChange={(e) => setRedact(e.target.checked)} />
          <span>
            <span className="font-medium">{t("kb.field.redact")}</span>
            <span className="block text-sm text-muted">{t("kb.field.redactHint")}</span>
          </span>
        </label>
        {redact !== doc.redact_credentials ? <Alert tone="warn">{t("kb.redactChanged")}</Alert> : null}
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await onSave(
                {
                  title: title.trim() || doc.title,
                  tags: tags.split(",").map((x) => x.trim()).filter(Boolean),
                  scope_notes: scope.trim() || null,
                  visibility,
                  redact_credentials: redact,
                },
                redact !== doc.redact_credentials,
              );
            }}
          >
            {redact !== doc.redact_credentials ? t("kb.saveReprocess") : t("common.save")}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
        </div>
      </div>
    </div>
  );
}
