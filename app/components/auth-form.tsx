"use client";

import { useForm } from "@tanstack/react-form";
import { Button, Card, Checkbox, Description, FieldError, Input, InputGroup, Label, Spinner, TextField } from "@heroui/react";
import { Eye, EyeOff } from "lucide-react";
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
    <Card className="gap-5 p-5 sm:gap-6 sm:p-8">
      <Card.Header className="gap-2">
        <h1 className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">{register ? text.registerTitle : text.signIn}</h1>
        <Card.Description className="leading-relaxed">{text.description}</Card.Description>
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
                  <Input className="min-h-12" autoComplete="name" />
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
                <Input className="min-h-12" inputMode="email" autoComplete={register ? "email" : "username"}
                  autoCapitalize="none" spellCheck={false} maxLength={254} />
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
                <InputGroup className="min-h-12">
                  <InputGroup.Input className="min-w-0" autoComplete={register ? "new-password" : "current-password"}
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
          {!register && (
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
              <Link href="/forgot-password" className="inline-flex min-h-11 w-fit max-w-full items-center rounded-sm text-sm leading-snug font-medium text-foreground underline decoration-current/50 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus sm:justify-self-end">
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
              <Button type="submit" variant="primary" fullWidth isPending={submitting}
                className="min-h-12 whitespace-normal [--accent-foreground:var(--color-black)]">
                {submitting && <Spinner aria-hidden="true" color="current" size="sm" />}
                {submitting ? (register ? text.creatingAccount : text.signingIn) : (register ? text.createAccount : text.signIn)}
              </Button>
            )}
          </form.Subscribe>
        </form>
      </Card.Content>
      {allowSignup && (
        <Card.Footer className="justify-center border-t border-border pt-2">
          <Button type="button" variant="ghost" className="min-h-11 max-w-full whitespace-normal"
            onPress={() => {
              form.reset();
              setError(undefined);
              setVerificationSent(false);
              setShowPassword(false);
              setRegister(!register);
            }}>
            {register ? text.signInLink : text.registerLink}
          </Button>
        </Card.Footer>
      )}
    </Card>
  );
}
