import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { Brand } from "./brand";
import { LanguageSelect } from "./language-select";

export function AuthScreen({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <main lang={locale} data-locale={locale} className="auth-screen min-h-dvh bg-surface-secondary">
      <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center gap-5 px-4 py-6 sm:gap-7 sm:px-8 sm:py-12">
        <div className="self-center"><Brand /></div>
        {children}
        <div className="self-center"><LanguageSelect locale={locale} /></div>
      </div>
    </main>
  );
}
