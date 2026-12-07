import { z } from "zod";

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

export const workspaceSchema = z.union([
  z.object({
    viewer: z.null(),
    allowSignup: z.boolean(),
    requireVerification: z.boolean(),
  }),
  z.object({
    viewer: z.object({ id: z.string(), name: z.string(), email: z.email() }),
    organizations: z.array(organizationSchema.extend({ role: z.string() })),
  }),
]);

export const deliverySchema = z.object({ delivery: z.enum(["sent", "preview"]) });

export const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(12).max(128),
});

export const overviewKey = (userId: string, slug: string) =>
  ["workspace", userId, "organization", slug, "overview"] as const;
