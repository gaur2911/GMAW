"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { Alert, Button, Card, Field, Pill, inputClass } from "@/components/ui";

export interface StudentRowView {
  id: string;
  roll_number: string;
  full_name: string;
  batch: string;
  research_id: string;
  consented: boolean;
  declined: boolean;
  active: boolean;
  first_login_pending: boolean;
  last_active: string | null;
}

interface Credential {
  full_name: string;
  roll_number: string;
  batch: string | null;
  password: string;
}

function downloadCsv(rows: Credential[]) {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [["Name", "Username (roll number)", "Temporary password", "Batch"].map(esc).join(",")];
  for (const r of rows) lines.push([r.full_name, r.roll_number, r.password, r.batch ?? ""].map(esc).join(","));
  const blob = new Blob([lines.join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `credentials-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function StudentsManager({ initial }: { initial: StudentRowView[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [roll, setRoll] = useState("");
  const [batch, setBatch] = useState("");
  const [csv, setCsv] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [sheet, setSheet] = useState<Credential[]>([]);

  async function post(body: unknown) {
    setBusy(true);
    setError(null);
    setErrors([]);
    const res = await fetch("/api/teacher/students", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) return setError(json.error ?? t("error.generic"));
    setSheet((s) => [...s, ...(json.created as Credential[])]);
    setErrors(json.errors ?? []);
    router.refresh();
  }

  async function patch(id: string, action: "reset_password" | "deactivate" | "activate", who?: StudentRowView) {
    const res = await fetch(`/api/teacher/students/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
    const json = await res.json();
    if (!res.ok) return setError(json.error ?? t("error.generic"));
    if (action === "reset_password" && who) setSheet((s) => [...s, { full_name: who.full_name, roll_number: who.roll_number, batch: who.batch, password: json.password }]);
    router.refresh();
  }

  async function remove(s: StudentRowView) {
    if (!confirm(t("students.confirmDelete", { name: s.full_name }))) return;
    const res = await fetch(`/api/teacher/students/${s.id}`, { method: "DELETE" });
    if (!res.ok) setError((await res.json()).error ?? t("error.generic"));
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {error ? <Alert tone="danger">{error}</Alert> : null}

      {sheet.length > 0 ? (
        <Card className="space-y-3">
          <h2 className="text-lg font-semibold">{t("students.sheet.title")}</h2>
          <Alert tone="warn">{t("students.sheet.warning")}</Alert>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-base">
              <thead>
                <tr className="border-b border-border text-sm text-muted">
                  <th className="py-2 pr-3">{t("students.col.name")}</th>
                  <th className="py-2 pr-3">{t("students.col.username")}</th>
                  <th className="py-2">{t("students.col.password")}</th>
                </tr>
              </thead>
              <tbody>
                {sheet.map((c, i) => (
                  <tr key={`${c.roll_number}-${i}`} className="border-b border-border">
                    <td className="py-2 pr-3">{c.full_name}</td>
                    <td className="py-2 pr-3 font-mono">{c.roll_number}</td>
                    <td className="py-2 font-mono">{c.password}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => downloadCsv(sheet)}>{t("students.sheet.download")}</Button>
            <Button variant="secondary" onClick={() => setSheet([])}>
              {t("students.sheet.clear")}
            </Button>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="text-lg font-semibold">{t("students.addOne")}</h2>
          <Field label={t("students.field.name")} htmlFor="s-name">
            <input id="s-name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label={t("students.field.roll")} htmlFor="s-roll" hint={t("students.field.rollHint")}>
            <input id="s-roll" className={inputClass} value={roll} autoCapitalize="none" onChange={(e) => setRoll(e.target.value)} />
          </Field>
          <Field label={t("students.field.batch")} htmlFor="s-batch">
            <input id="s-batch" className={inputClass} value={batch} onChange={(e) => setBatch(e.target.value)} />
          </Field>
          <Button
            disabled={busy || !name.trim() || !roll.trim()}
            onClick={async () => {
              await post({ mode: "one", full_name: name, roll_number: roll, batch: batch || null });
              setName("");
              setRoll("");
            }}
          >
            {t("students.add")}
          </Button>
        </Card>
        <Card className="space-y-3">
          <h2 className="text-lg font-semibold">{t("students.import")}</h2>
          <p className="text-sm text-muted">{t("students.importHint")}</p>
          <textarea className={`${inputClass} min-h-32 font-mono text-sm`} value={csv} onChange={(e) => setCsv(e.target.value)} placeholder={"Asha Rao, 22ME101, Batch A\nRavi Kumar, 22ME102, Batch A"} aria-label={t("students.import")} />
          <div className="flex flex-wrap gap-2">
            <input
              type="file"
              accept=".csv,text/csv,text/plain"
              aria-label={t("students.chooseCsv")}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setCsv(await f.text());
              }}
              className="min-h-11 text-sm"
            />
            <Button disabled={busy || !csv.trim()} onClick={async () => { await post({ mode: "csv", csv }); setCsv(""); }}>
              {t("students.importRun")}
            </Button>
          </div>
        </Card>
      </div>
      {errors.length > 0 ? (
        <Alert tone="warn">
          <ul className="list-disc pl-5">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </Alert>
      ) : null}

      <div className="space-y-3">
        {initial.length === 0 ? <p className="text-center text-muted">{t("students.empty")}</p> : null}
        {initial.map((s) => (
          <Card key={s.id} className="space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold">
                  {s.full_name} <span className="font-normal text-muted">({s.roll_number})</span>
                </h3>
                <p className="text-sm text-muted">
                  {s.research_id} {s.batch ? `· ${s.batch}` : ""} · {s.last_active ? t("students.lastActive", { when: new Date(s.last_active).toLocaleString("en-IN") }) : t("students.neverActive")}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {!s.active ? <Pill tone="danger">{t("students.inactive")}</Pill> : null}
                {s.declined ? <Pill tone="danger">{t("students.declined")}</Pill> : s.consented ? <Pill tone="success">{t("students.consented")}</Pill> : <Pill tone="warn">{t("students.noConsent")}</Pill>}
                {s.first_login_pending ? <Pill tone="neutral">{t("students.firstLogin")}</Pill> : null}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/teacher/analytics/students/${s.id}`} className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 font-semibold text-primary-fg">
                {t("students.viewActivity")}
              </Link>
              <Button variant="secondary" onClick={() => patch(s.id, "reset_password", s)}>
                {t("students.reset")}
              </Button>
              <Button variant="secondary" onClick={() => patch(s.id, s.active ? "deactivate" : "activate")}>
                {s.active ? t("students.deactivate") : t("students.activate")}
              </Button>
              <Button variant="ghost" onClick={() => remove(s)}>
                {t("students.delete")}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
