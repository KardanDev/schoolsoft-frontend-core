import { Card, Chip } from "@heroui/react";
import { ArrowRight, School } from "lucide-react";
import Link from "next/link";
import { formatSchoolRole, messages } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { getWorkspace, hasSessionCookie } from "@/lib/server-api";
import { AuthForm } from "./components/auth-form";
import { AuthScreen } from "./components/auth-screen";
import { OrganizationForm } from "./components/organization-form";
import { WorkspaceShell } from "./components/workspace-shell";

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
  const text = messages[locale].workspace;
  return (
    <WorkspaceShell locale={locale} viewerName={workspace.viewer.name}>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{text.schools}</h1>
      <p className="mt-2 text-sm text-muted">{text.chooseSchool}</p>
      <div className={`mt-8 grid items-start gap-5 ${canRegisterOrganization ? "lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]" : "max-w-3xl"}`}>
        <Card className="min-w-0 p-4 sm:p-5">
          <Card.Header>
            <Card.Title>{text.mySchools}</Card.Title>
          </Card.Header>
          <Card.Content>
            {workspace.organizations.length === 0 ? (
              <p className="rounded-lg bg-surface-secondary p-4 text-sm text-muted">{text.emptySchools}</p>
            ) : (
              <ul className="divide-y divide-separator">
                {workspace.organizations.map((organization) => (
                  <li key={organization.id}>
                    <Link href={organization.schoolSubdomain ? `/s/${organization.schoolSubdomain}` : `/org/${organization.slug}`}
                      className="flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-surface-secondary focus-visible:outline-2 focus-visible:outline-focus">
                      <School size={18} className="shrink-0 text-muted" aria-hidden="true" />
                      <span className="grid min-w-0 flex-1 justify-items-start gap-1 sm:flex sm:items-center sm:justify-between sm:gap-3">
                        <span className="min-w-0 wrap-break-word font-medium">{organization.name}</span>
                        <Chip size="sm" variant="soft">{formatSchoolRole(organization.role, locale)}</Chip>
                      </span>
                      <ArrowRight size={16} className="shrink-0 text-muted" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card.Content>
        </Card>
        {canRegisterOrganization && <Card className="min-w-0 p-4 sm:p-5">
          <Card.Header>
            <Card.Title>{text.createOrganizationTitle}</Card.Title>
            <Card.Description>{text.createOrganizationDetails}</Card.Description>
          </Card.Header>
          <Card.Content><OrganizationForm locale={locale} /></Card.Content>
        </Card>}
      </div>
    </WorkspaceShell>
  );
}
