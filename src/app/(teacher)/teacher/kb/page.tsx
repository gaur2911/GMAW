import { t } from "@/lib/i18n";
import { PageTitle } from "@/components/ui";
import { KbManager } from "./KbManager";

export const metadata = { title: "Knowledge base" };

export default function KnowledgeBasePage() {
  return (
    <>
      <PageTitle title={t("kb.title")} subtitle={t("kb.subtitle")} />
      <KbManager />
    </>
  );
}
