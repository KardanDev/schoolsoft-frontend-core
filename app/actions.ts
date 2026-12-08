"use server";

import { z } from "zod";
import { cookies } from "next/headers";
import { actionClient } from "@/lib/action-client";
import { deliverySchema, organizationInput, organizationSchema, slugSchema } from "@/lib/contracts";
import { localeCookie, locales } from "@/lib/i18n";
import { backend } from "@/lib/server-api";

export const setLanguage = actionClient.inputSchema(z.object({ locale: z.enum(locales) })).action(async ({ parsedInput }) => {
  (await cookies()).set(localeCookie, parsedInput.locale, {
    // Browser error pages read this display preference during recovery.
    httpOnly: false,
    maxAge: 365 * 24 * 60 * 60,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
});

export const createOrganization = actionClient.inputSchema(organizationInput).action(async ({ parsedInput }) => {
  const response = await backend("/v1/organizations", {
    method: "POST",
    body: JSON.stringify(parsedInput),
  });
  if (response.ok) {
    const organization = organizationSchema.parse(await response.json());
    return { slug: organization.slug };
  }
  if (response.status === 401) return { error: "Sign in to create an organization." };
  if (response.status === 403) return { error: "Verify your email to create an organization." };
  if (response.status === 409) return { error: "That organization slug is already in use." };
  if (response.status === 400) return { error: "Check the organization name and slug." };
  if (response.status === 429) return { error: "Wait before trying again." };
  throw new Error("The API could not create the organization");
});

export const sendTestEmail = actionClient.inputSchema(z.object({ slug: slugSchema })).action(async ({ parsedInput }) => {
  const response = await backend(`/v1/organizations/${parsedInput.slug}/notifications/test`, {
    method: "POST",
  });
  if (response.ok) return deliverySchema.parse(await response.json());
  if ([401, 403, 404].includes(response.status)) {
    return { error: "You no longer have access to send email for this organization." };
  }
  if (response.status === 429) return { error: "Wait a minute before sending another email." };
  throw new Error("The API could not send the notification");
});
