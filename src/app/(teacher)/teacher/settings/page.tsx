import { getSettings } from "@/lib/settings";
import { t } from "@/lib/i18n";
import { PageTitle } from "@/components/ui";
import { SettingsForm } from "./SettingsForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const settings = await getSettings(true);
  return (
    <>
      <PageTitle title={t("settings.title")} subtitle={t("settings.subtitle")} />
      <SettingsForm initial={settings} />
    </>
  );
}
