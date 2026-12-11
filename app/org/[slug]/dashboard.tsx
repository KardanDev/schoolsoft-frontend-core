"use client";

import { Button, Card, Chip } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { Building2, Mail, RefreshCw, UsersRound } from "lucide-react";
import { useAction } from "next-safe-action/hooks";
import { dashboardPath, overviewKey, overviewSchema, schoolOverviewSchema, type DashboardScope, type Overview } from "@/lib/contracts";
import { formatNumber, messages, type Locale } from "@/lib/i18n";
import { sendTestEmail } from "../../actions";

class OverviewRequestError extends Error {
  constructor(readonly status: number) {
    super("Could not refresh the organization.");
  }
}

export function Dashboard({ initialOverview, userId, locale, scope }: {
  initialOverview: Overview; userId: string; locale: Locale; scope: DashboardScope;
}) {
  const school = scope.kind === "school" ? messages[locale].school : undefined;
  const query = useQuery({
    queryKey: [...overviewKey(userId, scope.slug), scope.kind],
    initialData: initialOverview,
    async queryFn({ signal }) {
      const response = await fetch(`/api${dashboardPath(scope)}/overview`, { signal });
      if (!response.ok) throw new OverviewRequestError(response.status);
      const data = await response.json();
      if (scope.kind === "organization") return overviewSchema.parse(data);
      const overview = schoolOverviewSchema.parse(data);
      if (overview.viewer.id !== userId) throw new OverviewRequestError(401);
      return overview;
    },
  });

  const email = useAction(sendTestEmail);
  const { organization, role, memberCount, canSendNotification } = query.data;
  const result = email.result.data;
  const error = result && "error" in result ? result.error :
    email.result.serverError && (school?.notificationError ?? email.result.serverError);
  const delivery = result && "delivery" in result ? result.delivery : undefined;
  const text = messages[locale].states;
  const deniedStatus = query.error instanceof OverviewRequestError ? query.error.status : undefined;
  const roleLabel = school && (role === "owner" || role === "admin" || role === "member" || role === "principal")
    ? school.roles[role]
    : role;

  if (deniedStatus === 401 || deniedStatus === 403 || deniedStatus === 404) {
    return (
      <section lang={locale} role="alert" className="space-y-2">
        <h1 className="text-2xl font-semibold">{deniedStatus === 404 ? school?.missing ?? text.organizationMissing : text.forbidden}</h1>
        <p>{deniedStatus === 404 ? school?.missingDetails ?? text.organizationMissingDetails : text.forbiddenDetails}</p>
      </section>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-4">
          <div className="grid size-12 shrink-0 place-items-center rounded-xl border border-border bg-surface">
            <Building2 size={23} className="text-accent" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="wrap-break-word text-3xl font-semibold tracking-tight">{organization.name}</h1>
            <p className="mt-1 text-sm text-muted">{school?.overview ?? "Organization overview"}</p>
          </div>
        </div>
        <Button lang={locale} variant="ghost" size="sm" isPending={query.isFetching} onPress={() => void query.refetch()}>
          <RefreshCw size={15} aria-hidden="true" /> {text.refreshOverview}
        </Button>
      </div>
      {query.isFetching && <p lang={locale} role="status" className="mt-2 text-sm">{school?.loading ?? text.loadingOverview}</p>}
      {query.isError ? (
        <p lang={locale} role="alert" className="mt-6 text-sm text-foreground">{school?.overviewError ?? text.overviewError}</p>
      ) : (
        <div className="mt-8 grid items-start gap-5 md:grid-cols-2">
          <Card className="p-5">
            <Card.Header className="gap-2">
              <UsersRound size={20} className="text-muted" aria-hidden="true" />
              <Card.Title>{school?.membership ?? "Membership"}</Card.Title>
            </Card.Header>
            <Card.Content>
              <p className="text-3xl font-semibold tabular-nums">{formatNumber(memberCount, locale)}</p>
              <p className="mt-1 text-sm text-muted">{memberCount === 1
                ? school?.member ?? "Organization member"
                : school?.members ?? "Organization members"}</p>
              <div className="mt-4 flex items-center gap-2 border-t border-border pt-4 text-sm">
                <span className="text-muted">{school?.role ?? "Your role"}</span>
                <Chip size="sm" variant="soft">{roleLabel}</Chip>
              </div>
            </Card.Content>
          </Card>
          <Card className="p-5">
            <Card.Header className="gap-2">
              <Mail size={20} className="text-muted" aria-hidden="true" />
              <Card.Title>{school?.notifications ?? "Email notifications"}</Card.Title>
              <Card.Description>
                {canSendNotification
                  ? school?.notificationDetails ?? "Send a test message to the email address on your account."
                  : school?.notificationRestricted ?? "Organization owners and admins can send test messages."}
              </Card.Description>
            </Card.Header>
            {canSendNotification && (
              <Card.Content className="grid gap-3 pt-2">
                <Button variant="secondary" className="justify-self-start" isPending={email.isPending}
                  onPress={() => email.execute(scope)}>
                  {school?.sendTest ?? "Send test email"}
                </Button>
                {error && <p role="alert" className="text-sm text-danger">{error}</p>}
                {delivery === "sent" && (
                  <p role="status" className="text-sm text-success">{school?.testSent ?? "Resend accepted your test email."}</p>
                )}
                {delivery === "preview" && (
                  <p role="status" className="text-sm text-muted">{school?.testPreview ?? "Preview completed. No email was delivered."}</p>
                )}
              </Card.Content>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
