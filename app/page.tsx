import { Card, Chip } from "@heroui/react";
import { ArrowRight, Building2 } from "lucide-react";
import Link from "next/link";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { getWorkspace } from "@/lib/server-api";
import { AuthForm } from "./components/auth-form";
import { Brand } from "./components/brand";
import { LanguageSelect } from "./components/language-select";
import { OrganizationForm } from "./components/organization-form";
import { WorkspaceHeader } from "./components/workspace-header";

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [workspace, locale] = await Promise.all([getWorkspace(), getLocale()]);
  if ("allowSignup" in workspace) {
    return (
      <main lang={locale} data-locale={locale} className="mx-auto flex min-h-dvh max-w-6xl flex-col items-center justify-center gap-7 px-5 py-14">
        <Brand />
        <AuthForm locale={locale} allowSignup={workspace.allowSignup} requireVerification={workspace.requireVerification}
          verificationError={Boolean((await searchParams).error)} />
        <LanguageSelect locale={locale} />
      </main>
    );
  }

  return (
    <>
      <WorkspaceHeader name={workspace.viewer.name} />
      <main data-locale={locale} className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <h1 className="text-3xl font-semibold tracking-tight">Organizations</h1>
        <p className="mt-2 text-sm text-muted">Open an organization or create a new workspace.</p>
        <div className="mt-8 grid items-start gap-5 lg:grid-cols-[1.3fr_1fr]">
          <Card className="p-5">
            <Card.Header>
              <Card.Title>My organizations</Card.Title>
            </Card.Header>
            <Card.Content>
              {workspace.organizations.length === 0 ? (
                <p lang={locale} className="rounded-lg border border-dashed border-border p-5 text-sm text-foreground">
                  {messages[locale].states.emptyOrganizations}
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {workspace.organizations.map((organization) => (
                    <li key={organization.id}>
                      <Link href={`/org/${organization.slug}`}
                        className="flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-default">
                        <Building2 size={18} className="shrink-0 text-muted" aria-hidden="true" />
                        <span className="min-w-0 flex-1 wrap-break-word font-medium">{organization.name}</span>
                        <Chip size="sm" variant="soft">{organization.role}</Chip>
                        <ArrowRight size={16} className="shrink-0" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card.Content>
          </Card>
          <Card className="p-5">
            <Card.Header>
              <Card.Title>Create an organization</Card.Title>
              <Card.Description>The slug becomes part of its dashboard URL.</Card.Description>
            </Card.Header>
            <Card.Content><OrganizationForm /></Card.Content>
          </Card>
        </div>
      </main>
    </>
  );
}
