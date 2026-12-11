import { z } from "zod";
import { isSchoolLabel } from "./school-site";

export const slugSchema = z.string().min(3).max(50).regex(
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  "Use lowercase letters, numbers and single hyphens.",
);
export const organizationInput = z.object({
  name: z.string().trim().min(2).max(80),
  slug: slugSchema,
});

export const organizationSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: slugSchema,
});

export const overviewSchema = z.object({
  organization: organizationSchema,
  role: z.string(),
  memberCount: z.number().int().nonnegative(),
  canSendNotification: z.boolean(),
});
export type Overview = z.infer<typeof overviewSchema>;
export const schoolSubdomainSchema = z.string().refine(isSchoolLabel);
export const schoolSummarySchema = z.object({ name: z.string(), subdomain: schoolSubdomainSchema });
export const schoolOverviewSchema = overviewSchema.extend({
  organization: organizationSchema.extend({ slug: z.string() }),
  viewer: z.object({ id: z.string(), name: z.string() }),
});

export const dashboardScopeSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("organization"), slug: slugSchema }),
  z.object({ kind: z.literal("school"), slug: schoolSubdomainSchema }),
]);
export type DashboardScope = z.infer<typeof dashboardScopeSchema>;

export function dashboardPath({ kind, slug }: DashboardScope) {
  return kind === "school" ? `/schools/${slug}` : `/organizations/${slug}`;
}

export const workspaceSchema = z.union([
  z.object({
    viewer: z.null(),
  }),
  z.object({
    viewer: z.object({ id: z.string(), name: z.string(), email: z.email() }),
    organizations: z.array(organizationSchema.extend({
      role: z.string(),
      schoolSubdomain: schoolSubdomainSchema.optional(),
    })),
  }),
]);

export const deliverySchema = z.object({ delivery: z.enum(["sent", "preview"]) });

export const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(12).max(128),
});

export const principalActivationInput = z.strictObject({
  token: z.string().length(43).regex(/^[A-Za-z0-9_-]+$/),
  name: z.string().trim().min(2).max(100),
  password: credentialsSchema.shape.password,
});

export function principalActivationSchoolPath(value: unknown, origin: string) {
  if (typeof value !== "string") return;
  try {
    const url = new URL(value);
    const subdomain = url.pathname.startsWith("/s/") ? url.pathname.slice(3) : "";
    if (url.origin === origin && !url.username && !url.password && !url.search && !url.hash &&
      schoolSubdomainSchema.safeParse(subdomain).success) {
      return `/s/${subdomain}`;
    }
  } catch {
    return;
  }
}

export const overviewKey = (userId: string, slug: string) =>
  ["workspace", userId, "organization", slug, "overview"] as const;
