"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { t } from "@/lib/i18n";
import { createBrowser } from "@/lib/supabase/browser";
import { prepareImage } from "@/lib/imageClient";
import { Alert, Button, Card, ProgressBar, Spinner } from "@/components/ui";

interface Picked {
  id: string;
  name: string;
  blob: Blob;
  url: string;
}

type Phase = "pick" | "preparing" | "uploading" | "reading" | "rejected";

const TIPS = ["upload.tip1", "upload.tip2", "upload.tip3", "upload.tip4"] as const;

export function UploadClient({ exerciseId }: { exerciseId: string }) {
  const router = useRouter();
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [phase, setPhase] = useState<Phase>("pick");
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [percent, setPercent] = useState(0);

  async function addFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    setError(null);
    setPhase("preparing");
    try {
      const next: Picked[] = [];
      for (const f of Array.from(list)) {
        if (picked.length + next.length >= 6) break;
        if (f.size > 40 * 1024 * 1024) throw new Error(t("upload.tooBig"));
        const blob = await prepareImage(f);
        next.push({ id: `${Date.now()}-${next.length}`, name: f.name, blob, url: URL.createObjectURL(blob) });
      }
      setPicked((p) => [...p, ...next]);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : t("upload.prepareFailed"));
    }
    setPhase("pick");
  }

  async function send() {
    setError(null);
    setPhase("uploading");
    setPercent(5);
    const res = await fetch("/api/submissions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ exerciseId, imageCount: picked.length }) });
    const created = await res.json();
    if (!res.ok) {
      setPhase("pick");
      return setError(created.error ?? t("error.generic"));
    }
    const supabase = createBrowser();
    for (const [i, up] of (created.uploads as { path: string; token: string }[]).entries()) {
      const { error: upErr } = await supabase.storage.from("submissions").uploadToSignedUrl(up.path, up.token, picked[i].blob, { contentType: "image/jpeg" });
      if (upErr) {
        setPhase("pick");
        return setError(t("upload.uploadFailed"));
      }
      setPercent(Math.round(((i + 1) / picked.length) * 80) + 5);
    }
    setPhase("reading");
    setPercent(90);
    const proc = await fetch(`/api/submissions/${created.submissionId}/process`, { method: "POST" });
    const out = await proc.json();
    if (!proc.ok) {
      setPhase("pick");
      return setError(out.error ?? t("error.generic"));
    }
    if (out.status === "rejected") {
      setReason(out.reason);
      return setPhase("rejected");
    }
    router.push(`/results/${created.submissionId}/review`);
  }

  async function manual() {
    setError(null);
    const res = await fetch("/api/submissions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ exerciseId, imageCount: 0 }) });
    const created = await res.json();
    if (!res.ok) return setError(created.error ?? t("error.generic"));
    router.push(`/results/${created.submissionId}/review`);
  }

  if (phase === "uploading" || phase === "reading") {
    return (
      <Card className="space-y-3">
        <p className="text-lg font-semibold">{phase === "uploading" ? t("upload.uploading") : t("upload.reading")}</p>
        <ProgressBar percent={percent} label={t("upload.progress")} />
        <p className="text-sm text-muted">{t("upload.wait")}</p>
      </Card>
    );
  }

  if (phase === "rejected") {
    return (
      <Card className="space-y-3">
        <Alert tone="warn">{t("upload.rejected")}</Alert>
        {reason ? <p className="text-muted">{reason}</p> : null}
        <h2 className="font-semibold">{t("upload.tipsTitle")}</h2>
        <ul className="list-disc space-y-1 pl-5">
          {TIPS.map((k) => (
            <li key={k}>{t(k)}</li>
          ))}
        </ul>
        <Button
          className="w-full"
          onClick={() => {
            setPicked([]);
            setPhase("pick");
          }}
        >
          {t("upload.tryAgain")}
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <p>{t("upload.intro")}</p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
          {TIPS.map((k) => (
            <li key={k}>{t(k)}</li>
          ))}
        </ul>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button onClick={() => camera.current?.click()} disabled={picked.length >= 6 || phase === "preparing"}>
            {t("upload.takePhoto")}
          </Button>
          <Button variant="secondary" onClick={() => gallery.current?.click()} disabled={picked.length >= 6 || phase === "preparing"}>
            {t("upload.choose")}
          </Button>
        </div>
        <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        <input ref={gallery} type="file" accept="image/*,.heic,.heif" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        {phase === "preparing" ? <Spinner label={t("upload.preparing")} /> : null}
      </Card>

      {picked.length > 0 ? (
        <Card className="space-y-3">
          <h2 className="font-semibold">{t("upload.selected", { n: picked.length })}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {picked.map((p, i) => (
              <li key={p.id} className="space-y-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={t("upload.imageAlt", { n: i + 1 })} className="aspect-video w-full rounded-xl border border-border object-cover" />
                <Button variant="ghost" className="w-full" onClick={() => setPicked((x) => x.filter((y) => y.id !== p.id))}>
                  {t("upload.remove")}
                </Button>
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted">{t("upload.viewsHint")}</p>
          <Button className="w-full" onClick={send}>
            {t("upload.send")}
          </Button>
        </Card>
      ) : null}

      {error ? <Alert tone="danger">{error}</Alert> : null}

      <Card className="space-y-2">
        <p className="text-sm text-muted">{t("upload.manualHint")}</p>
        <Button variant="secondary" onClick={manual}>
          {t("upload.manual")}
        </Button>
      </Card>
    </div>
  );
}
