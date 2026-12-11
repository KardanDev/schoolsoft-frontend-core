import { StatusPage } from "@/app/components/status-page";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { webOrigin } from "@/lib/server-api";

export default async function SchoolNotFound() {
  const locale = await getLocale();
  const { school, states } = messages[locale];
  return (
    <StatusPage locale={locale} title={school.missing} description={school.missingDetails}>
      <a className="rounded-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus" href={webOrigin()}>
        {states.home}
      </a>
    </StatusPage>
  );
}
