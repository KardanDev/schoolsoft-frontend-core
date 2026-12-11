import type { Metadata } from "next";
import { AuthScreen } from "@/app/components/auth-screen";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { PrincipalActivation } from "./principal-activation";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: messages[locale].activation.title,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default async function ActivatePage() {
  const locale = await getLocale();
  return (
    <AuthScreen locale={locale}>
      <PrincipalActivation locale={locale} />
    </AuthScreen>
  );
}
