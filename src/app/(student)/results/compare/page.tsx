import { notFound } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { admin } from "@/lib/supabase/admin";
import { getAttempts } from "@/lib/results/queries";
import { PARAM_KEYS, PARAM_LABELS, flatten } from "@/lib/results/types";
import { Card, LinkButton, PageTitle } from "@/components/ui";
import { RadarCard } from "@/components/charts/LazyCharts";
import { toPublicUrl } from "@/lib/supabase/urls";

export const dynamic = "force-dynamic";
export const metadata = { title: "Compare attempts" };

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ a?: string; b?: string }> }) {
  const { a, b } = await searchParams;
  const s = await requireStudent();
  if (!a || !b) notFound();
  const all = await getAttempts(s.userId);
  const A = all.find((x) => x.id === a && x.values);
  const B = all.find((x) => x.id === b && x.values);
  if (!A || !B) notFound();

  const fa = flatten(A.values!);
  const fb = flatten(B.values!);
  const rows: { label: string; a: number | null; b: number | null }[] = [
    { label: t("result.total"), a: fa.total_score, b: fb.total_score },
    { label: t("review.technique"), a: fa.technique_score, b: fb.technique_score },
    ...PARAM_KEYS.map((k) => ({ label: PARAM_LABELS[k], a: fa[`${k}_score`] as number | null, b: fb[`${k}_score`] as number | null })),
    { label: t("review.amperage"), a: fa.amperage_score, b: fb.amperage_score },
  ];

  // First picture of each attempt, as a signed link.
  const db = admin();
  const urls: Record<string, string | null> = {};
  for (const x of [A, B]) {
    const { data: img } = await db.from("submission_images").select("storage_path").eq("submission_id", x.id).order("position").limit(1).maybeSingle();
    if (img) {
      const { data: signed } = await db.storage.from("submissions").createSignedUrl(img.storage_path as string, 3600);
      urls[x.id] = signed?.signedUrl ? toPublicUrl(signed.signedUrl) : null;
    } else urls[x.id] = null;
  }

  const labelA = t("results.attemptN", { n: A.attempt });
  const labelB = t("results.attemptN", { n: B.attempt });
  const values = (v: typeof A.values) => Object.fromEntries(PARAM_KEYS.map((k) => [k, v!.technique[k].score]));

  return (
    <div className="space-y-4">
      <PageTitle title={t("compare.title")} subtitle={A.exerciseTitle} />
      <div className="grid grid-cols-2 gap-3">
        {[A, B].map((x, i) => (
          <Card key={x.id} className="space-y-2">
            <p className="font-semibold">{i === 0 ? labelA : labelB}</p>
            <p className="text-sm text-muted">{new Date(x.createdAt).toLocaleDateString("en-IN")}</p>
            {urls[x.id] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={urls[x.id]!} alt={t("compare.imageAlt", { n: x.attempt })} className="w-full rounded-lg border border-border" />
            ) : null}
          </Card>
        ))}
      </div>
      <Card>
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border text-sm text-muted">
              <th className="py-2"> </th>
              <th className="py-2">{labelA}</th>
              <th className="py-2">{labelB}</th>
              <th className="py-2">{t("compare.change")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const d = r.a != null && r.b != null ? Math.round((r.b - r.a) * 10) / 10 : null;
              return (
                <tr key={r.label} className="border-b border-border">
                  <th scope="row" className="py-2 font-medium">
                    {r.label}
                  </th>
                  <td className="py-2">{r.a ?? "-"}</td>
                  <td className="py-2">{r.b ?? "-"}</td>
                  <td className={`py-2 font-semibold ${d == null || d === 0 ? "" : d > 0 ? "text-success" : "text-danger"}`}>{d == null ? "-" : d > 0 ? `+${d}` : d}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <Card>
        <RadarCard series={[{ label: labelA, values: values(A.values) }, { label: labelB, values: values(B.values) }]} />
      </Card>
      <LinkButton href="/results" variant="secondary">
        {t("common.back")}
      </LinkButton>
    </div>
  );
}
