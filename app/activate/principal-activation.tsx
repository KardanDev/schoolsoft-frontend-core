"use client";

import { Card, Link, Spinner } from "@heroui/react";
import { useEffect, useRef, useState } from "react";
import { principalActivationInput } from "@/lib/contracts";
import { messages, type Locale } from "@/lib/i18n";
import { PrincipalActivationForm, type ActivationOutcome } from "./principal-activation-form";

type ActivationState = ActivationOutcome | { kind: "loading" } | { kind: "ready"; token: string };

export function PrincipalActivation({ locale }: { locale: Locale }) {
  const text = messages[locale].activation;
  const [state, setState] = useState<ActivationState>({ kind: "loading" });
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // Read the fragment after hydration. Replacing the current entry keeps it out of Back history.
    const frame = window.requestAnimationFrame(() => {
      const fragment = new URLSearchParams(window.location.hash.slice(1));
      const tokens = fragment.getAll("token");
      const token = principalActivationInput.shape.token.safeParse(tokens.length === 1 ? tokens[0] : null);
      if (window.location.hash) {
        try {
          window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
        } catch {
          // A browser restriction on history changes should not block a valid invitation.
        }
      }
      setState(token.success ? { kind: "ready", token: token.data } : { kind: "invalid" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const kind = state.kind;
  const outcome = kind === "invalid" || kind === "conflict" || kind === "success";
  useEffect(() => {
    if (outcome) heading.current?.focus();
  }, [outcome]);

  const headingText = {
    loading: text.title,
    ready: text.title,
    invalid: text.invalidTitle,
    conflict: text.conflictTitle,
    success: text.successTitle,
  }[kind];
  const description = {
    loading: text.description,
    ready: text.description,
    invalid: text.invalidDetails,
    conflict: text.conflictDetails,
    success: text.successDetails,
  }[kind];
  const linkClass = "min-h-11 w-fit max-w-full gap-2 text-sm font-medium text-foreground underline underline-offset-4";

  return (
    <>
      <Card.Header className="gap-2">
        <h1 ref={heading} tabIndex={outcome ? -1 : undefined}
          className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">
          {headingText}
        </h1>
        <Card.Description className="leading-relaxed text-foreground">{description}</Card.Description>
      </Card.Header>
      {kind !== "invalid" && (
        <Card.Content>
          {kind === "loading" && (
            <p role="status" className="flex min-h-12 items-center gap-3 text-sm text-foreground">
              <Spinner aria-hidden="true" size="sm" /> {text.loading}
            </p>
          )}
          {kind === "ready" && (
            <PrincipalActivationForm locale={locale} token={state.token} onOutcome={setState} />
          )}
          {kind === "conflict" && <Link className={linkClass} href="/">{text.signIn}</Link>}
          {kind === "success" && (
            <Link className={linkClass} href={state.schoolPath}>
              {text.openSchool} <Link.Icon aria-hidden="true" className="shrink-0" />
            </Link>
          )}
        </Card.Content>
      )}
    </>
  );
}
