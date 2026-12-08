import { Card } from "@heroui/react";
import Link from "next/link";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { AuthScreen } from "../components/auth-screen";

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: messages[locale].auth.passwordHelp };
}

export default async function PasswordHelpPage() {
  const locale = await getLocale();
  const text = messages[locale].auth;

  return (
    <AuthScreen locale={locale}>
      <Card className="gap-5 p-5 sm:gap-6 sm:p-8">
        <Card.Header className="gap-2">
          <h1 className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">{text.passwordHelp}</h1>
          <Card.Description className="leading-relaxed">{text.passwordHelpDetails}</Card.Description>
        </Card.Header>
        <Card.Content>
          <Link href="/" className="inline-flex min-h-11 max-w-full items-center rounded-sm text-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus">
            {text.signInLink}
          </Link>
        </Card.Content>
      </Card>
    </AuthScreen>
  );
}
