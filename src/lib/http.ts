import { NextResponse } from "next/server";
import type { ZodType } from "zod";

export function jsonError(message: string, status = 400, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

/** Reads and validates a JSON body. Returns the data or a 400 response. */
export async function readJson<T>(req: Request, schema: ZodType<T>): Promise<{ data: T } | { error: NextResponse }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { error: jsonError("The request body must be valid JSON.") };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { error: jsonError(`Invalid input${first ? `: ${first.path.join(".")} ${first.message}` : "."}`) };
  }
  return { data: parsed.data };
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
