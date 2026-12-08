"use client";

import { useForm } from "@tanstack/react-form";
import { Button, Card, FieldError, Input, Label, TextField } from "@heroui/react";
import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { organizationInput, credentialsSchema } from "@/lib/contracts";
import { messages, type Locale } from "@/lib/i18n";

type AuthError = "unverified" | "rateLimited" | "registerFailed" | "signInFailed" | "unavailable";

export function AuthForm({ allowSignup, requireVerification, verificationError, locale }: {
  allowSignup: boolean;
  requireVerification: boolean;
  verificationError: boolean;
  locale: Locale;
}) {
  const router = useRouter();
  const text = messages[locale].auth;
  const [register, setRegister] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [error, setError] = useState<AuthError>();

  const form = useForm({
    defaultValues: { name: "", email: "", password: "" },
    async onSubmit({ value }) {
      setError(undefined);
      setVerificationSent(false);
      const route = register ? "sign-up/email" : "sign-in/email";
      const { email, password, name } = value;
      try {
        const response = await fetch(`/api/auth/${route}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email, password, ...(register ? { name } : {}), callbackURL: "/" }),
        });
        if (response.ok) {
          if (register && requireVerification) {
            setRegister(false);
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
        <form noValidate className="grid gap-4" onSubmit={(event) => {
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
          <form.Field name="email" validators={{ onSubmit: credentialsSchema.shape.email }}>
            {(field) => (
              <TextField name={field.name} type="email" value={field.state.value} onChange={field.handleChange}
                isInvalid={field.state.meta.errors.length > 0} isRequired>
                <Label>{text.email}</Label>
                <Input autoComplete="email" />
                <FieldError>{text.emailError}</FieldError>
              </TextField>
            )}
          </form.Field>
          <form.Field name="password" validators={{ onSubmit: credentialsSchema.shape.password }}>
            {(field) => (
              <TextField name={field.name} type="password" value={field.state.value} onChange={field.handleChange}
                isInvalid={field.state.meta.errors.length > 0} isRequired>
                <Label>{text.password}</Label>
                <Input autoComplete={register ? "new-password" : "current-password"} />
                <FieldError>{text.passwordError}</FieldError>
              </TextField>
            )}
          </form.Field>
          {verificationError && !verificationSent && !error && (
            <p role="alert" className="text-sm text-danger">{text.verificationError}</p>
          )}
          {error && <p role="alert" className="text-sm text-danger">{text[error]}</p>}
          {verificationSent && <p role="status" className="text-sm text-muted">{text.verificationSent}</p>}
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(submitting) => (
              <Button type="submit" variant="primary" fullWidth isPending={submitting}>
                {register ? text.createAccount : text.signIn}
                <ArrowRight aria-hidden="true" size={16} />
              </Button>
            )}
          </form.Subscribe>
        </form>
      </Card.Content>
      {allowSignup && (
        <Card.Footer className="justify-center">
          <button type="button" className="cursor-pointer text-sm font-medium text-accent underline-offset-4 hover:underline"
            onClick={() => {
              form.reset();
              setError(undefined);
              setVerificationSent(false);
              setRegister(!register);
            }}>
            {register ? text.signInLink : text.registerLink}
          </button>
        </Card.Footer>
      )}
    </Card>
  );
}
