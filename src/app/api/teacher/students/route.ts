import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { readJson, jsonError, errorMessage } from "@/lib/http";
import { createStudent, parseStudentCsv, type CreatedStudent } from "@/lib/students";

const Body = z.union([
  z.object({ mode: z.literal("one"), full_name: z.string().min(1).max(120), roll_number: z.string().min(1).max(40), batch: z.string().max(60).nullish() }),
  z.object({ mode: z.literal("csv"), csv: z.string().min(1).max(200_000) }),
]);

/** Adds one student, or many from CSV text. Passwords are returned once and never stored in readable form. */
export async function POST(req: Request) {
  const auth = await apiSession("teacher");
  if ("error" in auth) return auth.error;
  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;

  const created: CreatedStudent[] = [];
  const errors: string[] = [];

  if (parsed.data.mode === "one") {
    try {
      created.push(await createStudent(parsed.data));
    } catch (e) {
      return jsonError(errorMessage(e), 400);
    }
  } else {
    const { rows, errors: parseErrors } = parseStudentCsv(parsed.data.csv);
    errors.push(...parseErrors);
    if (rows.length > 300) return jsonError("Please import at most 300 students at a time.");
    for (const row of rows) {
      try {
        created.push(await createStudent(row));
      } catch (e) {
        errors.push(`${row.roll_number}: ${errorMessage(e)}`);
      }
    }
  }
  return NextResponse.json({ created, errors });
}
