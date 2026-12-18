import { NextResponse } from "next/server";
import { apiSession } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";

/** The student's most recent conversation. Only what the student may see: no sources, no flags. */
export async function GET() {
  const auth = await apiSession("student");
  if ("error" in auth) return auth.error;
  const db = admin();
  const { data: conv } = await db
    .from("tutor_conversations")
    .select("id")
    .eq("student_id", auth.session.userId)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!conv) return NextResponse.json({ conversationId: null, messages: [] });
  const { data: msgs } = await db
    .from("tutor_messages")
    .select("id, role, text, diagram_ids, created_at")
    .eq("conversation_id", conv.id)
    .order("created_at", { ascending: true })
    .limit(60);
  return NextResponse.json({
    conversationId: conv.id,
    messages: (msgs ?? []).map((m) => ({ id: m.id, role: m.role, text: m.text, diagramIds: m.diagram_ids ?? [] })),
  });
}
