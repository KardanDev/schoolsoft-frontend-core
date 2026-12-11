const schoolLabel = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const serviceHosts = new Set(["www", "api", "admin", "backoffice"]);

export function isSchoolLabel(value: string) {
  return schoolLabel.test(value);
}

export function schoolHost(
  host: string | null,
  webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:3000",
  portalDomain = process.env.SCHOOL_PORTAL_DOMAIN,
) {
  if (!host) return;
  const base = new URL(webOrigin);
  const domain = base.hostname === "localhost" ? base.hostname : portalDomain;
  if (!domain || domain === "vercel.app" || domain.endsWith(".vercel.app")) return;
  if (domain !== "localhost" && base.protocol !== "https:") return;
  if (base.hostname !== domain && !base.hostname.endsWith(`.${domain}`)) return;
  if (host.toLowerCase() === base.host) return;

  const suffix = `.${domain}${base.port ? `:${base.port}` : ""}`;
  const authority = host.toLowerCase();
  if (!authority.endsWith(suffix)) return;
  const subdomain = authority.slice(0, -suffix.length);
  if (!isSchoolLabel(subdomain) || serviceHosts.has(subdomain)) return;
  return { subdomain, origin: `${base.protocol}//${authority}` };
}
