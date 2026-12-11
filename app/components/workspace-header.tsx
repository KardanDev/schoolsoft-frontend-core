import { Brand } from "./brand";
import { SignOut } from "./sign-out";
import type { Locale } from "@/lib/i18n";

export function WorkspaceHeader({ name, locale, returnTo }: { name: string; locale?: Locale; returnTo?: string }) {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-8">
        <Brand />
        <div className="flex items-center gap-3">
          <span className="hidden max-w-52 truncate text-sm font-medium sm:inline">{name}</span>
          <SignOut locale={locale} returnTo={returnTo} />
        </div>
      </div>
    </header>
  );
}
