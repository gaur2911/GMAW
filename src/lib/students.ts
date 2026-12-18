import { randomInt } from "node:crypto";
import { admin } from "@/lib/supabase/admin";
import { usernameToEmail } from "@/lib/env";
import { logEvent } from "@/lib/events";

/**
 * Student account helpers (server only).
 * Students have no e-mail. Their login is the roll number, mapped to a private
 * e-mail-shaped name inside Supabase Auth. Passwords are random and shown ONCE.
 */

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I to avoid copy mistakes

export function generatePassword(): string {
  const pick = (n: number) => Array.from({ length: n }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `${pick(4)}-${pick(4)}`;
}

export interface NewStudent {
  full_name: string;
  roll_number: string;
  batch?: string | null;
}

export interface CreatedStudent {
  id: string;
  full_name: string;
  roll_number: string;
  batch: string | null;
  research_id: string;
  password: string;
}

export async function createStudent(input: NewStudent): Promise<CreatedStudent> {
  const db = admin();
  const roll = input.roll_number.trim();
  const name = input.full_name.trim();
  if (!roll || !name) throw new Error("Name and roll number are required.");
  if (roll.includes("@") || /\s/.test(roll)) throw new Error(`Roll number "${roll}" must not contain spaces or @.`);

  const { data: existing } = await db.from("students").select("id").eq("roll_number", roll).maybeSingle();
  if (existing) throw new Error(`Roll number ${roll} already exists.`);

  const password = generatePassword();
  const { data: user, error } = await db.auth.admin.createUser({
    email: usernameToEmail(roll),
    password,
    email_confirm: true,
    user_metadata: { role: "student" },
  });
  if (error || !user.user) throw new Error(error?.message ?? "Could not create the login.");
  const id = user.user.id;

  const { error: pErr } = await db.from("profiles").insert({
    id,
    role: "student",
    display_name: name,
    username: roll,
    must_change_password: true,
  });
  if (pErr) {
    await db.auth.admin.deleteUser(id);
    throw new Error(pErr.message);
  }
  // Alternate the test form so half of the class takes form A first (counterbalanced design).
  const { count } = await db.from("students").select("id", { count: "exact", head: true });
  const { data: student, error: sErr } = await db
    .from("students")
    .insert({ id, roll_number: roll, full_name: name, batch: input.batch?.trim() || null, pretest_form: (count ?? 0) % 2 === 0 ? "A" : "B" })
    .select("research_id")
    .single();
  if (sErr) {
    await db.auth.admin.deleteUser(id);
    throw new Error(sErr.message);
  }
  return { id, full_name: name, roll_number: roll, batch: input.batch?.trim() || null, research_id: student.research_id as string, password };
}

export async function resetStudentPassword(studentId: string): Promise<string> {
  const db = admin();
  const password = generatePassword();
  const { error } = await db.auth.admin.updateUserById(studentId, { password });
  if (error) throw new Error(error.message);
  await db.from("profiles").update({ must_change_password: true }).eq("id", studentId);
  return password;
}

export async function setStudentActive(studentId: string, active: boolean) {
  const db = admin();
  await db.from("profiles").update({ active }).eq("id", studentId);
  await db.auth.admin.updateUserById(studentId, { ban_duration: active ? "none" : "876000h" });
}

/**
 * Deletes everything about a participant: uploaded images, every database row (through
 * cascading deletes) and the login. Only the research ID is kept, in deletion_log, so it is
 * never reused.
 */
export async function deleteStudentData(studentId: string): Promise<void> {
  const db = admin();
  const { data: student } = await db.from("students").select("research_id").eq("id", studentId).maybeSingle();
  if (!student) return;

  // Storage objects live under <student id>/<submission id>/<n>.jpg
  const bucket = db.storage.from("submissions");
  const { data: folders } = await bucket.list(studentId, { limit: 1000 });
  for (const f of folders ?? []) {
    const { data: files } = await bucket.list(`${studentId}/${f.name}`, { limit: 1000 });
    const paths = (files ?? []).map((x) => `${studentId}/${f.name}/${x.name}`);
    if (paths.length) await bucket.remove(paths);
  }

  await db.from("deletion_log").upsert({ research_id: student.research_id });
  await logEvent(null, "data_deletion", { research_id: student.research_id });
  await db.auth.admin.deleteUser(studentId); // cascades to profiles, students and all student data
}

/** Parses the bulk-import CSV: columns name, roll, batch (header row optional, comma or tab separated). */
export function parseStudentCsv(text: string): { rows: NewStudent[]; errors: string[] } {
  const rows: NewStudent[] = [];
  const errors: string[] = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  lines.forEach((line, i) => {
    const cells = line.split(/[,\t]/).map((c) => c.trim().replace(/^"|"$/g, ""));
    if (i === 0 && /^(name|full.?name|student)/i.test(cells[0]) && /roll|id|number/i.test(cells[1] ?? "")) return; // header
    if (cells.length < 2 || !cells[0] || !cells[1]) {
      errors.push(`Line ${i + 1}: needs at least a name and a roll number.`);
      return;
    }
    rows.push({ full_name: cells[0], roll_number: cells[1], batch: cells[2] || null });
  });
  return { rows, errors };
}
