import { Card, Chip } from "@heroui/react";
import { ArrowRight, Building2 } from "lucide-react";
import Link from "next/link";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { getWorkspace, hasSessionCookie } from "@/lib/server-api";
import { AuthForm } from "./components/auth-form";
import { AuthScreen } from "./components/auth-screen";
import { OrganizationForm } from "./components/organization-form";
import { WorkspaceHeader } from "./components/workspace-header";

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [hasSession, locale] = await Promise.all([hasSessionCookie(), getLocale()]);
  const workspace = hasSession ? await getWorkspace() : null;
  if (!workspace?.viewer) {
    return (
      <AuthScreen locale={locale}>
        <AuthForm locale={locale}
          verificationError={Boolean((await searchParams).error)} />
      </AuthScreen>
    );
  }

  const canRegisterOrganization = !workspace.organizations.some(({ role }) => role === "principal");
  return (
    <>
      <WorkspaceHeader name={workspace.viewer.name} />
      <main data-locale={locale} className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <h1 className="text-3xl font-semibold tracking-tight">Organizations</h1>
        <p className="mt-2 text-sm text-muted">{canRegisterOrganization ? "Open an organization or create a new workspace." : "Open your school workspace."}</p>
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
                      <Link href={organization.schoolSubdomain ? `/s/${organization.schoolSubdomain}` : `/org/${organization.slug}`}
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
          {canRegisterOrganization && <Card className="p-5">
            <Card.Header>
              <Card.Title>Create an organization</Card.Title>
              <Card.Description>The slug becomes part of its dashboard URL.</Card.Description>
            </Card.Header>
            <Card.Content><OrganizationForm /></Card.Content>
          </Card>}
        </div>
      </main>
    </>
  );
}
