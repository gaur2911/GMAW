import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { readJson, jsonError, errorMessage } from "@/lib/http";
import { resetStudentPassword, setStudentActive, deleteStudentData } from "@/lib/students";

const Body = z.object({ action: z.enum(["reset_password", "deactivate", "activate"]) });

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await apiSession("teacher");
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;
  try {
    if (parsed.data.action === "reset_password") {
      return NextResponse.json({ password: await resetStudentPassword(id) });
    }
    await setStudentActive(id, parsed.data.action === "activate");
    return NextResponse.json({ ok: true });
  } catch (e) {
    return jsonError(errorMessage(e), 400);
  }
}

/** Removes a participant and all of their data (used for withdrawal requests). */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await apiSession("teacher");
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  try {
    await deleteStudentData(id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return jsonError(errorMessage(e), 400);
  }
}
