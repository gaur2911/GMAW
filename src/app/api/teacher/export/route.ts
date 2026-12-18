import { apiSession } from "@/lib/auth";
import { jsonError, errorMessage } from "@/lib/http";
import { EXPORT_KINDS, buildCsv, buildSummaryPdf, buildZip, type ExportKind } from "@/lib/export";

export const maxDuration = 120;

/** GET /api/teacher/export?kind=prepost | all | pdf  ... anonymous research IDs only. */
export async function GET(req: Request) {
  const auth = await apiSession("teacher");
  if ("error" in auth) return auth.error;
  const kind = new URL(req.url).searchParams.get("kind") ?? "all";
  const stamp = new Date().toISOString().slice(0, 10);
  try {
    if (kind === "all") {
      return new Response(Buffer.from(await buildZip()), { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="gmaw-research-export-${stamp}.zip"` } });
    }
    if (kind === "pdf") {
      return new Response(Buffer.from(await buildSummaryPdf()), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="gmaw-pilot-summary-${stamp}.pdf"` } });
    }
    if ((EXPORT_KINDS as readonly string[]).includes(kind)) {
      return new Response(await buildCsv(kind as ExportKind), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${kind}-${stamp}.csv"` } });
    }
    return jsonError("Unknown export.");
  } catch (e) {
    return jsonError(errorMessage(e), 500);
  }
}
