"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <main className="mx-auto max-w-2xl px-6 py-20">
          <h1 className="text-2xl font-semibold">SchoolSoft is temporarily unavailable</h1>
          <button className="mt-5 cursor-pointer font-medium text-accent hover:underline" onClick={reset}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
