import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { LoginForm } from "./LoginForm";
import { ThemeToggle } from "@/components/ThemeToggle";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const s = await getSession();
  if (s) redirect(s.profile.role === "teacher" ? "/teacher/analytics" : "/home");
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-10">
      <div>
        <h1 className="text-3xl font-bold">{t("app.name")}</h1>
        <p className="mt-2 text-muted">{t("login.intro")}</p>
      </div>
      <LoginForm />
      <p className="text-sm text-muted">{t("login.help")}</p>
      <div className="flex items-center justify-between">
        <ThemeToggle />
        <a href="/privacy" className="text-sm underline">
          {t("nav.privacy")}
        </a>
      </div>
    </main>
  );
}
