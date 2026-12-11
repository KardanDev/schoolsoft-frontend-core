import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { forbidden, notFound, redirect } from "next/navigation";
import { overviewSchema, slugSchema } from "@/lib/contracts";
import { getLocale } from "@/lib/i18n/server";
import { backend, getWorkspace } from "@/lib/server-api";
import { WorkspaceHeader } from "../../components/workspace-header";
import { Dashboard } from "./dashboard";
import { OrganizationQueryProvider } from "./query-provider";

export const metadata = { title: "Organization overview" };

export default async function OrganizationPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = slugSchema.safeParse((await params).slug);
  if (!slug.success) notFound();

  const [workspace, response, locale] = await Promise.all([
    getWorkspace(),
    backend(`/v1/organizations/${slug.data}/overview`),
    getLocale(),
  ]);
  if (workspace.viewer === null) redirect("/");
  if (response.status === 404) notFound();
  if (response.status === 403) forbidden();
  if (!response.ok) throw new Error("The SchoolSoft API could not load this organization");
  const overview = overviewSchema.parse(await response.json());

  return (
    <>
      <WorkspaceHeader name={workspace.viewer.name} />
      <main data-locale={locale} className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
        <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-accent hover:underline">
          <ArrowLeft size={16} aria-hidden="true" /> All organizations
        </Link>
        <OrganizationQueryProvider key={workspace.viewer.id}>
          <Dashboard initialOverview={overview} userId={workspace.viewer.id} locale={locale}
            scope={{ kind: "organization", slug: slug.data }} />
        </OrganizationQueryProvider>
      </main>
    </>
  );
}
