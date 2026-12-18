import { requireStudent } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { ChangePasswordForm } from "./ChangePasswordForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Choose a password" };

export default async function ChangePasswordPage() {
  await requireStudent({ allowIncomplete: true });
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-4 py-10">
      <h1 className="text-2xl font-bold">{t("password.title")}</h1>
      <p className="text-muted">{t("password.intro")}</p>
      <ChangePasswordForm />
    </main>
  );
}
