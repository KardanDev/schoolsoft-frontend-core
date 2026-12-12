"use client";

import { Button, Card, Chip } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { Mail, RefreshCw, UsersRound } from "lucide-react";
import { useAction } from "next-safe-action/hooks";
import { dashboardPath, overviewKey, overviewSchema, schoolOverviewSchema, type DashboardScope, type Overview } from "@/lib/contracts";
import { formatNumber, formatSchoolRole, messages, type Locale } from "@/lib/i18n";
import { sendTestEmail } from "../../actions";

class OverviewRequestError extends Error {
  constructor(readonly status: number) {
    super("Could not refresh the organization.");
  }
}

export function Dashboard({ initialOverview, userId, locale, scope }: {
  initialOverview: Overview; userId: string; locale: Locale; scope: DashboardScope;
}) {
  const { school, states: text, workspace } = messages[locale];
  const schoolScope = scope.kind === "school";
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
    email.result.serverError && school.notificationError;
  const delivery = result && "delivery" in result ? result.delivery : undefined;
  const deniedStatus = query.error instanceof OverviewRequestError ? query.error.status : undefined;
  const roleLabel = formatSchoolRole(role, locale);

  if (deniedStatus === 401 || deniedStatus === 403 || deniedStatus === 404) {
    return (
      <section lang={locale} role="alert" className="space-y-2">
        <h1 className="text-2xl font-semibold">
          {deniedStatus === 404 ? (schoolScope ? school.missing : text.organizationMissing) : text.forbidden}
        </h1>
        <p>{deniedStatus === 404 ? (schoolScope ? school.missingDetails : text.organizationMissingDetails) : text.forbiddenDetails}</p>
      </section>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-separator pb-5 sm:pb-6">
        <div className="min-w-0 max-w-3xl">
          <p className="mb-2 text-sm font-medium text-muted">{schoolScope ? school.overview : workspace.organizationOverview}</p>
          <h1 className="wrap-break-word text-3xl font-semibold tracking-tight sm:text-4xl">{organization.name}</h1>
        </div>
        <Button variant="outline" className="min-h-11" isPending={query.isFetching} onPress={() => void query.refetch()}>
          <RefreshCw size={15} aria-hidden="true" /> {text.refreshOverview}
        </Button>
      </div>
      {query.isFetching && <p role="status" className="mt-2 text-sm">{schoolScope ? school.loading : text.loadingOverview}</p>}
      {query.isError ? (
        <p role="alert" className="mt-6 text-sm text-foreground">{schoolScope ? school.overviewError : text.overviewError}</p>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:gap-5">
          <Card className="min-w-0 p-4 sm:p-6">
            <Card.Header className="flex-row items-center gap-3">
              <span className="grid size-9 place-items-center rounded-lg bg-surface-secondary text-muted"><UsersRound size={19} aria-hidden="true" /></span>
              <Card.Title>{schoolScope ? school.membership : workspace.organizationMembership}</Card.Title>
            </Card.Header>
            <Card.Content className="pt-2">
              <p className="text-4xl font-semibold tabular-nums tracking-tight">{formatNumber(memberCount, locale)}</p>
              <p className="mt-1 text-sm text-muted">{memberCount === 1
                ? (schoolScope ? school.member : workspace.organizationMember)
                : (schoolScope ? school.members : workspace.organizationMembers)}</p>
              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-separator pt-4 text-sm">
                <span className="text-muted">{school.role}</span>
                <Chip size="sm" variant="soft">{roleLabel}</Chip>
              </div>
            </Card.Content>
          </Card>
          <Card className="min-w-0 p-4 sm:p-6">
            <Card.Header className="flex-row items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-secondary text-muted"><Mail size={19} aria-hidden="true" /></span>
              <Card.Title>{school.notifications}</Card.Title>
            </Card.Header>
            <Card.Content className="grid content-start gap-3 pt-2">
              <p className="text-sm text-muted">
                {canSendNotification
                  ? school.notificationDetails
                  : (schoolScope ? school.notificationRestricted : workspace.organizationNotificationRestricted)}
              </p>
              {canSendNotification && (
                <Button variant="secondary" className="min-h-11 justify-self-start" isPending={email.isPending}
                  onPress={() => email.execute(scope)}>
                  {school.sendTest}
                </Button>
              )}
              {error && <p role="alert" className="text-sm text-danger">{error}</p>}
              {delivery && <p role="status" className="text-sm text-muted">{delivery === "sent" ? school.testSent : school.testPreview}</p>}
            </Card.Content>
          </Card>
        </div>
      )}
    </>
  );
}
