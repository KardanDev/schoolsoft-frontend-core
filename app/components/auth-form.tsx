"use client";

import { useForm } from "@tanstack/react-form";
import { Button, Card, Checkbox, Description, FieldError, Input, Label, Spinner, TextField } from "@heroui/react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { z } from "zod";
import { organizationInput, credentialsSchema } from "@/lib/contracts";
import { messages, type Locale } from "@/lib/i18n";

type AuthError = "unverified" | "rateLimited" | "registerFailed" | "signInFailed" | "unavailable" | "emailSignInOnly";

const identifierSchema = z.string().trim().min(1).max(254);

export function AuthForm({ allowSignup, requireVerification, verificationError, locale }: {
  allowSignup: boolean;
  requireVerification: boolean;
  verificationError: boolean;
  locale: Locale;
}) {
  const router = useRouter();
  const text = messages[locale].auth;
  const [register, setRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [error, setError] = useState<AuthError>();
  const formElement = useRef<HTMLFormElement>(null);
  const identifierValidator: z.ZodType<string, string> = register ? credentialsSchema.shape.email : identifierSchema;

  const form = useForm({
    defaultValues: { name: "", identifier: "", password: "", rememberMe: false },
    onSubmitInvalid({ formApi }) {
      const { fields } = formApi.getAllErrors();
      const firstInvalid = (register ? ["name", "identifier", "password"] as const : ["identifier", "password"] as const)
        .find((name) => fields[name]?.errors.length);
      if (firstInvalid) {
        const input = formElement.current?.elements.namedItem(firstInvalid);
        if (input instanceof HTMLInputElement) input.focus();
      }
    },
    async onSubmit({ value }) {
      setError(undefined);
      setVerificationSent(false);
      const route = register ? "sign-up/email" : "sign-in/email";
      const { identifier, password, name, rememberMe } = value;
      const email = identifier.trim();
      if (!register && !credentialsSchema.shape.email.safeParse(email).success) {
        setError("emailSignInOnly");
        return;
      }
      try {
        const response = await fetch(`/api/auth/${route}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email, password, ...(register ? { name } : { rememberMe }), callbackURL: "/" }),
        });
        if (response.ok) {
          if (register && requireVerification) {
            setRegister(false);
            setShowPassword(false);
            form.reset();
            setVerificationSent(true);
          } else {
            router.refresh();
          }
          return;
        }
        const result = await response.json().catch(() => null);
        if (result?.code === "EMAIL_NOT_VERIFIED") {
          setError("unverified");
        } else if (response.status === 429) {
          setError("rateLimited");
        } else {
          setError(register ? "registerFailed" : "signInFailed");
        }
      } catch {
        setError("unavailable");
      }
    },
  });

  return (
    <Card className="w-full max-w-md p-6 sm:p-8">
      <Card.Header className="gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{register ? text.registerTitle : text.signIn}</h1>
        <Card.Description>{text.description}</Card.Description>
      </Card.Header>
      <Card.Content>
        <form ref={formElement} noValidate className="grid gap-4" onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}>
          {register && (
            <form.Field name="name" validators={{ onSubmit: organizationInput.shape.name }}>
              {(field) => (
                <TextField name={field.name} value={field.state.value} onChange={field.handleChange}
                  isInvalid={field.state.meta.errors.length > 0} isRequired>
                  <Label>{text.name}</Label>
                  <Input autoComplete="name" />
                  <FieldError>{text.nameError}</FieldError>
                </TextField>
              )}
            </form.Field>
          )}
          <form.Field name="identifier" validators={{ onSubmit: identifierValidator }}>
            {(field) => (
              <TextField name={field.name} type={register ? "email" : "text"} value={field.state.value} onChange={field.handleChange}
                isInvalid={field.state.meta.errors.length > 0} isRequired>
                <Label>{register ? text.email : text.identifier}</Label>
                <Input autoComplete={register ? "email" : "username"} autoCapitalize="none" spellCheck={false} maxLength={254} />
                {!register && <Description className="text-foreground">{text.identifierHint}</Description>}
                <FieldError>{register ? text.emailError : text.identifierError}</FieldError>
              </TextField>
            )}
          </form.Field>
          <form.Field name="password" validators={{ onSubmit: credentialsSchema.shape.password }}>
            {(field) => (
              <TextField name={field.name} type={showPassword ? "text" : "password"} value={field.state.value} onChange={field.handleChange}
                isInvalid={field.state.meta.errors.length > 0} isRequired>
                <Label>{text.password}</Label>
                <div className="flex items-center gap-2">
                  <Input className="min-w-0 flex-1" autoComplete={register ? "new-password" : "current-password"} spellCheck={false} autoCapitalize="none" />
                  <Button type="button" variant="ghost" isIconOnly aria-label={showPassword ? text.hidePassword : text.showPassword}
                    onPress={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
                  </Button>
                </div>
                <FieldError>{text.passwordError}</FieldError>
              </TextField>
            )}
          </form.Field>
          {!register && (
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <form.Field name="rememberMe">
                {(field) => (
                  <Checkbox name={field.name} isSelected={field.state.value} onChange={field.handleChange}>
                    <Checkbox.Content>
                      <Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>
                      {text.rememberMe}
                    </Checkbox.Content>
                  </Checkbox>
                )}
              </form.Field>
              <Link href="/forgot-password" className="text-sm font-medium text-foreground underline underline-offset-4">
                {text.forgotPassword}
              </Link>
            </div>
          )}
          {verificationError && !verificationSent && !error && (
            <p role="alert" className="text-sm text-danger">{text.verificationError}</p>
          )}
          {error && <p role="alert" className="text-sm text-danger">{text[error]}</p>}
          {verificationSent && <p role="status" className="text-sm text-muted">{text.verificationSent}</p>}
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(submitting) => (
              <Button type="submit" variant="primary" fullWidth isPending={submitting} className="[--accent-foreground:var(--color-black)]">
                {submitting ? (register ? text.creatingAccount : text.signingIn) : (register ? text.createAccount : text.signIn)}
                {submitting ? <Spinner aria-hidden="true" color="current" size="sm" /> : <ArrowRight aria-hidden="true" size={16} />}
              </Button>
            )}
          </form.Subscribe>
        </form>
      </Card.Content>
      {allowSignup && (
        <Card.Footer className="justify-center">
          <button type="button" className="cursor-pointer text-sm font-medium text-foreground underline-offset-4 hover:underline"
            onClick={() => {
              form.reset();
              setError(undefined);
              setVerificationSent(false);
              setShowPassword(false);
              setRegister(!register);
            }}>
            {register ? text.signInLink : text.registerLink}
          </button>
        </Card.Footer>
      )}
    </Card>
  );
}
