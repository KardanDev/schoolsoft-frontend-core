const authRoutes = {
  GET: new Set(["verify-email"]),
  POST: new Set(["sign-in/email", "sign-up/email", "sign-out"]),
};

export function allowedAuthPath(method: "GET" | "POST", path: string[]) {
  const route = path.join("/");
  return authRoutes[method].has(route) ? route : undefined;
}

export function authRedirect(location: string, origin: string) {
  const url = new URL(location, origin);
  return url.origin === origin ? url.toString() : undefined;
}
