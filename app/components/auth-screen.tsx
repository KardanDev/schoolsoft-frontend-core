import { Card } from "@heroui/react";
import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { Brand } from "./brand";
import { LanguageSelect } from "./language-select";

export function AuthScreen({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <main lang={locale} data-locale={locale} className="auth-screen min-h-dvh bg-surface-secondary">
      <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center gap-4 px-4 py-6 sm:gap-5 sm:px-8 sm:py-12">
        <header className="grid items-center justify-items-center gap-3 min-[360px]:grid-cols-[auto_minmax(0,1fr)] min-[360px]:justify-items-start">
          <Brand />
          <div className="min-w-0 max-w-full min-[360px]:justify-self-end">
            <LanguageSelect locale={locale} />
          </div>
        </header>
        <Card className="gap-5 p-5 sm:gap-6 sm:p-8">{children}</Card>
      </div>
    </main>
  );
}
