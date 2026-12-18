import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** The front door: send each person to the right place. */
export default async function Root() {
  const s = await getSession();
  if (!s) redirect("/login");
  redirect(s.profile.role === "teacher" ? "/teacher/analytics" : "/home");
}
