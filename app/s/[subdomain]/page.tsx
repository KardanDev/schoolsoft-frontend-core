import { ArrowLeft } from "lucide-react";
import { headers } from "next/headers";
import { forbidden, notFound } from "next/navigation";
import { AuthForm } from "@/app/components/auth-form";
import { AuthScreen } from "@/app/components/auth-screen";
import { WorkspaceHeader } from "@/app/components/workspace-header";
import { Dashboard } from "@/app/org/[slug]/dashboard";
import { OrganizationQueryProvider } from "@/app/org/[slug]/query-provider";
import { schoolOverviewSchema, schoolSubdomainSchema, schoolSummarySchema } from "@/lib/contracts";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { schoolHost } from "@/lib/school-site";
import { backend, hasSessionCookie, webOrigin } from "@/lib/server-api";

export default async function SchoolPage({ params, searchParams }: {
  params: Promise<{ subdomain: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [route, incoming, locale, hasSession] = await Promise.all([
    params, headers(), getLocale(), hasSessionCookie(),
  ]);
  const subdomain = schoolSubdomainSchema.safeParse(route.subdomain);
  const host = schoolHost(incoming.get("host"));
  if (!subdomain.success || (host && host.subdomain !== subdomain.data)) notFound();
  const path = `/v1/schools/${subdomain.data}`;
  const response = hasSession ? await backend(`${path}/overview`, { incoming }) : undefined;

  if (response?.ok) {
    const { viewer, ...overview } = schoolOverviewSchema.parse(await response.json());
    return (
      <>
        <WorkspaceHeader name={viewer.name} locale={locale} returnTo={host ? "/" : `/s/${subdomain.data}`} />
        <main lang={locale} className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
          <a href={webOrigin()} className="mb-6 inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus">
            <ArrowLeft size={16} aria-hidden="true" /> {messages[locale].states.allOrganizations}
          </a>
          <OrganizationQueryProvider key={viewer.id}>
            <Dashboard initialOverview={overview} userId={viewer.id} locale={locale}
              scope={{ kind: "school", slug: subdomain.data }} />
          </OrganizationQueryProvider>
        </main>
      </>
    );
  }
  if (response && ![401, 403, 404].includes(response.status)) {
    throw new Error("The SchoolSoft API could not load the school overview");
  }

  const summary = await backend(path, { incoming });
  if (summary.status === 404) notFound();
  if (!summary.ok) throw new Error("The SchoolSoft API could not identify the school");
  if (response?.status === 403 || response?.status === 404) forbidden();

  const { name } = schoolSummarySchema.parse(await summary.json());
  return (
    <AuthScreen locale={locale}>
      <AuthForm locale={locale} schoolName={name} verificationError={Boolean((await searchParams).error)}
        helpHref={host ? "/forgot-password" : `/forgot-password?school=${subdomain.data}`} />
    </AuthScreen>
  );
}
