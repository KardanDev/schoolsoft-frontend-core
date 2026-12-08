import { Card } from "@heroui/react";
import Link from "next/link";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { Brand } from "../components/brand";
import { LanguageSelect } from "../components/language-select";

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: messages[locale].auth.passwordHelp };
}

export default async function PasswordHelpPage() {
  const locale = await getLocale();
  const text = messages[locale].auth;

  return (
    <main lang={locale} className="mx-auto flex min-h-dvh max-w-6xl flex-col items-center justify-center gap-7 px-5 py-14">
      <Brand />
      <Card className="w-full max-w-md p-6 sm:p-8">
        <Card.Header className="gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{text.passwordHelp}</h1>
          <Card.Description>{text.passwordHelpDetails}</Card.Description>
        </Card.Header>
        <Card.Content>
          <Link href="/" className="text-sm font-medium text-foreground underline underline-offset-4">
            {text.signInLink}
          </Link>
        </Card.Content>
      </Card>
      <LanguageSelect locale={locale} />
    </main>
  );
}
