import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { StatusPage } from "./components/status-page";

export default async function Forbidden() {
  const locale = await getLocale();
  const text = messages[locale].states;
  return <StatusPage locale={locale} title={text.forbidden} description={text.forbiddenDetails} />;
}
