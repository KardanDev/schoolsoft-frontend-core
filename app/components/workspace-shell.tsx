import { Button, Popover } from "@heroui/react";
import { ChevronDown, LayoutDashboard, School, UserRound } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { messages, type Locale } from "@/lib/i18n";
import { Brand } from "./brand";
import { LanguageSelect } from "./language-select";
import { SignOut } from "./sign-out";

export function WorkspaceShell({ children, locale, viewerName, schoolsHref = "/", school }: {
  children: ReactNode;
  locale: Locale;
  viewerName: string;
  schoolsHref?: string;
  school?: { name: string; href: string };
}) {
  const text = messages[locale].workspace;
  const destinations = [
    ...(school ? [{ label: text.overview, href: school.href, icon: LayoutDashboard, current: true }] : []),
    { label: text.allSchools, href: schoolsHref, icon: School, current: !school },
  ];

  return (
    <div lang={locale} className="workspace-shell min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <a href="#workspace-main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-3 focus:outline-2 focus:outline-focus">
        {text.skipToContent}
      </a>
      <aside className="hidden border-r border-separator bg-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto">
        <div className="flex min-h-19 items-center px-6"><Brand href={schoolsHref} /></div>
        <nav aria-label={text.navigation} className="px-3 pt-4">
          <ul className="grid gap-1">
            {destinations.map(({ label, href, icon: Icon, current }) => (
              <li key={href}>
                <Link href={href} aria-current={current ? "page" : undefined}
                  className="flex min-h-11 items-center gap-3 rounded-lg border-s-[3px] border-transparent px-3 py-2 text-sm font-medium text-muted hover:bg-surface-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-[current=page]:border-accent aria-[current=page]:bg-surface-secondary aria-[current=page]:text-foreground">
                  <Icon size={18} aria-hidden="true" className="shrink-0" /> {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="border-b border-separator bg-surface">
          <div className="mx-auto flex min-h-19 max-w-7xl flex-wrap items-center justify-between gap-x-5 gap-y-2 px-4 py-3 sm:flex-nowrap sm:px-8">
            <div className="flex min-w-0 items-center gap-2.5">
              <School size={19} className="shrink-0 text-muted" aria-hidden="true" />
              <span className="truncate text-sm font-semibold" title={school?.name}>{school?.name ?? text.portal}</span>
            </div>
            <div className="flex max-w-full shrink-0 items-center gap-2 sm:gap-3">
              <LanguageSelect locale={locale} />
              <Popover>
                <Button variant="secondary" aria-label={text.account} className="size-11 px-0 sm:w-auto sm:px-3">
                  <UserRound size={18} aria-hidden="true" />
                  <span className="hidden max-w-32 truncate text-sm sm:inline">{viewerName}</span>
                  <ChevronDown size={14} aria-hidden="true" className="hidden sm:block" />
                </Button>
                <Popover.Content placement="bottom end" className="w-64 max-w-[calc(100vw-2rem)]">
                  <Popover.Dialog lang={locale} className="grid gap-3">
                    <Popover.Heading>{text.account}</Popover.Heading>
                    <p className="wrap-break-word text-sm text-muted">{viewerName}</p>
                    <SignOut locale={locale} returnTo={school?.href} />
                  </Popover.Dialog>
                </Popover.Content>
              </Popover>
            </div>
          </div>
        </header>
        <main id="workspace-main" tabIndex={-1} data-locale={locale}
          className="mx-auto max-w-7xl px-4 pt-7 pb-[calc(6rem+env(safe-area-inset-bottom))] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-focus sm:px-8 sm:pt-10 lg:pb-12">
          {children}
        </main>
      </div>
      <nav aria-label={text.navigation} className="fixed inset-x-0 bottom-0 z-20 border-t border-separator bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="mx-auto flex max-w-md gap-2 px-4 py-1.5">
          {destinations.map(({ label, href, icon: Icon, current }) => (
            <li key={href} className="min-w-0 flex-1">
              <Link href={href} aria-current={current ? "page" : undefined}
                className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg px-2 py-1 text-center text-xs font-medium text-muted hover:bg-surface-secondary focus-visible:outline-2 focus-visible:outline-focus aria-[current=page]:bg-surface-secondary aria-[current=page]:font-semibold aria-[current=page]:text-foreground">
                <Icon size={18} aria-hidden="true" /> {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
