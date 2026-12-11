"use client";

import { useForm } from "@tanstack/react-form";
import { Button, Card, Checkbox, Description, FieldError, Input, InputGroup, Label, Spinner, TextField } from "@heroui/react";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { z } from "zod";
import { credentialsSchema } from "@/lib/contracts";
import { messages, type Locale } from "@/lib/i18n";

type AuthError = "unverified" | "rateLimited" | "signInFailed" | "unavailable" | "emailSignInOnly";

const identifierSchema = z.string().trim().min(1).max(254);

export function AuthForm({ verificationError, locale, schoolName, helpHref = "/forgot-password" }: {
  verificationError: boolean;
  locale: Locale;
  schoolName?: string;
  helpHref?: string;
}) {
  const router = useRouter();
  const text = messages[locale].auth;
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<AuthError>();
  const formElement = useRef<HTMLFormElement>(null);

  const form = useForm({
    defaultValues: { identifier: "", password: "", rememberMe: false },
    onSubmitInvalid({ formApi }) {
      const { fields } = formApi.getAllErrors();
      const firstInvalid = (["identifier", "password"] as const)
        .find((name) => fields[name]?.errors.length);
      if (firstInvalid) {
        const input = formElement.current?.elements.namedItem(firstInvalid);
        if (input instanceof HTMLInputElement) input.focus();
      }
    },
    async onSubmit({ value }) {
      setError(undefined);
      const { identifier, password, rememberMe } = value;
      const email = identifier.trim();
      if (!credentialsSchema.shape.email.safeParse(email).success) {
        setError("emailSignInOnly");
        return;
      }
      try {
        const response = await fetch("/api/auth/sign-in/email", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email, password, rememberMe, callbackURL: "/" }),
        });
        if (response.ok) {
          router.refresh();
          return;
        }
        const result = await response.json().catch(() => null);
        if (result?.code === "EMAIL_NOT_VERIFIED") {
          setError("unverified");
        } else if (response.status === 429) {
          setError("rateLimited");
        } else if (response.status >= 500) {
          setError("unavailable");
        } else {
          setError("signInFailed");
        }
      } catch {
        setError("unavailable");
      }
    },
  });

  return (
    <>
      <Card.Header className="gap-2">
        <h1 className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">{text.signIn}</h1>
        <Card.Description className="wrap-break-word leading-relaxed">
          {schoolName ? <>{text.schoolDescription} <span className="font-medium text-foreground">{schoolName}</span></> : text.description}
        </Card.Description>
      </Card.Header>
      <Card.Content>
        <form ref={formElement} method="post" noValidate className="grid gap-4" onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}>
          <form.Field name="identifier" validators={{ onSubmit: identifierSchema }}>
            {(field) => (
              <TextField name={field.name} value={field.state.value} onChange={field.handleChange}
                isInvalid={field.state.meta.errors.length > 0} isRequired>
                <Label>{text.identifier}</Label>
                <Input className="min-h-12 text-base sm:text-sm" inputMode="email" autoComplete="username"
                  autoCapitalize="none" spellCheck={false} maxLength={254} />
                <Description className="text-foreground">{text.identifierHint}</Description>
                <FieldError>{text.identifierError}</FieldError>
              </TextField>
            )}
          </form.Field>
          <form.Field name="password" validators={{ onSubmit: credentialsSchema.shape.password }}>
            {(field) => (
              <TextField name={field.name} type={showPassword ? "text" : "password"} value={field.state.value} onChange={field.handleChange}
                isInvalid={field.state.meta.errors.length > 0} isRequired>
                <Label>{text.password}</Label>
                <InputGroup className="min-h-12">
                  <InputGroup.Input className="min-w-0 text-base sm:text-sm" autoComplete="current-password"
                    spellCheck={false} autoCapitalize="none" />
                  <InputGroup.Suffix className="shrink-0 border-s-0 px-0.5">
                    <Button type="button" variant="ghost" isIconOnly className="size-11 text-foreground"
                      aria-label={showPassword ? text.hidePassword : text.showPassword} onPress={() => setShowPassword(!showPassword)}>
                      {showPassword ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
                    </Button>
                  </InputGroup.Suffix>
                </InputGroup>
                <FieldError>{text.passwordError}</FieldError>
              </TextField>
            )}
          </form.Field>
          <div className="grid items-center gap-y-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-x-3">
            <form.Field name="rememberMe">
              {(field) => (
                <Checkbox className="min-w-0 justify-self-start" name={field.name}
                  isSelected={field.state.value} onChange={field.handleChange}>
                  <Checkbox.Content className="min-h-11 gap-2">
                    <Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>
                    <span className="min-w-0 wrap-break-word leading-snug">{text.rememberMe}</span>
                  </Checkbox.Content>
                </Checkbox>
              )}
            </form.Field>
              <Link href={helpHref} className="inline-flex min-h-11 w-fit max-w-full items-center rounded-sm text-sm leading-snug font-medium text-foreground underline decoration-current/50 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus sm:justify-self-end">
                {text.forgotPassword}
              </Link>
          </div>
          {verificationError && !error && (
            <p role="alert" className="text-sm text-danger">{text.verificationError}</p>
          )}
          {error && <p role="alert" className="text-sm text-danger">{text[error]}</p>}
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(submitting) => (
              <Button type="submit" variant="primary" fullWidth isPending={submitting}
                className="min-h-12 whitespace-normal [--accent-foreground:var(--color-black)]">
                {submitting && <Spinner aria-hidden="true" color="current" size="sm" />}
                {submitting ? text.signingIn : text.signIn}
              </Button>
            )}
          </form.Subscribe>
        </form>
      </Card.Content>
    </>
  );
}
