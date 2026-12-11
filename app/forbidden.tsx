import { headers } from "next/headers";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { schoolHost } from "@/lib/school-site";
import { webOrigin } from "@/lib/server-api";
import { StatusPage } from "./components/status-page";

export default async function Forbidden() {
  const [locale, incoming] = await Promise.all([getLocale(), headers()]);
  const text = messages[locale].states;
  return (
    <StatusPage locale={locale} title={text.forbidden} description={text.forbiddenDetails}>
      {schoolHost(incoming.get("host")) && (
        <a className="rounded-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus" href={webOrigin()}>
          {text.home}
        </a>
      )}
    </StatusPage>
  );
}
