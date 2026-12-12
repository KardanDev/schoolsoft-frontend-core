import Link from "next/link";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { StatusPage } from "../../components/status-page";

export default async function OrganizationNotFound() {
  const locale = await getLocale();
  const { states: text, workspace } = messages[locale];
  return (
    <StatusPage locale={locale} title={text.organizationMissing} description={text.organizationMissingDetails}>
      <Link href="/" className="font-medium text-foreground underline underline-offset-4">{workspace.allSchools}</Link>
    </StatusPage>
  );
}
