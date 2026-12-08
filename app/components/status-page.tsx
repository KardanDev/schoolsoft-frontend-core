import Link from "next/link";
import type { ReactNode } from "react";
import { messages, type Locale } from "@/lib/i18n";

export function StatusPage({
  locale, title, description, children,
}: {
  locale: Locale;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <main lang={locale} className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 max-w-prose text-sm text-foreground">{description}</p>
      <div className="mt-5">
        {children ?? <Link href="/" className="font-medium text-foreground underline underline-offset-4">
          {messages[locale].states.home}
        </Link>}
      </div>
    </main>
  );
}
