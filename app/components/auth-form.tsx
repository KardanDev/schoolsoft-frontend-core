"use client";

import { useForm } from "@tanstack/react-form";
import { Button, Card, FieldError, Input, Label, TextField } from "@heroui/react";
import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { organizationInput, credentialsSchema } from "@/lib/contracts";

export function AuthForm({ allowSignup, requireVerification, verificationError }: {
  allowSignup: boolean;
  requireVerification: boolean;
  verificationError: boolean;
}) {
  const router = useRouter();
  const [register, setRegister] = useState(false);
  const [status, setStatus] = useState<string>();
  const [error, setError] = useState<string>();

  const form = useForm({
    defaultValues: { name: "", email: "", password: "" },
    async onSubmit({ value }) {
      setError(undefined);
      setStatus(undefined);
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
            setStatus("Check your inbox for a verification link, then sign in.");
          } else {
            router.refresh();
          }
          return;
        }
        const result = await response.json().catch(() => null);
        if (result?.code === "EMAIL_NOT_VERIFIED") {
          setError("Verify your email using the link in your inbox before signing in.");
        } else if (response.status === 429) {
          setError("Too many attempts. Wait a minute before trying again.");
        } else {
          setError(register ? "Could not create your account." : "Could not sign in. Check your email and password.");
        }
      } catch {
        setError("SchoolSoft is temporarily unavailable. Try again shortly.");
      }
    },
  });

  return (
    <Card className="w-full max-w-md p-6 sm:p-8">
      <Card.Header className="gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{register ? "Create your account" : "Sign in"}</h1>
        <Card.Description>Access your SchoolSoft organizations.</Card.Description>
      </Card.Header>
      <Card.Content>
        <form className="grid gap-4" onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}>
          {register && (
            <form.Field name="name" validators={{ onSubmit: organizationInput.shape.name }}>
              {(field) => (
                <TextField name={field.name} value={field.state.value} onChange={field.handleChange}
                  isInvalid={field.state.meta.errors.length > 0} isRequired>
                  <Label>Full name</Label>
                  <Input autoComplete="name" />
                  <FieldError>Enter a name between 2 and 80 characters.</FieldError>
                </TextField>
              )}
            </form.Field>
          )}
          <form.Field name="email" validators={{ onSubmit: credentialsSchema.shape.email }}>
            {(field) => (
              <TextField name={field.name} type="email" value={field.state.value} onChange={field.handleChange}
                isInvalid={field.state.meta.errors.length > 0} isRequired>
                <Label>Email</Label>
                <Input autoComplete="email" />
                <FieldError>Enter a valid email address.</FieldError>
              </TextField>
            )}
          </form.Field>
          <form.Field name="password" validators={{ onSubmit: credentialsSchema.shape.password }}>
            {(field) => (
              <TextField name={field.name} type="password" value={field.state.value} onChange={field.handleChange}
                isInvalid={field.state.meta.errors.length > 0} isRequired>
                <Label>Password</Label>
                <Input autoComplete={register ? "new-password" : "current-password"} />
                <FieldError>Use 12 to 128 characters.</FieldError>
              </TextField>
            )}
          </form.Field>
          {verificationError && !status && !error && (
            <p role="alert" className="text-sm text-danger">The verification link could not be used. Sign in to request a new one.</p>
          )}
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          {status && <p role="status" className="text-sm text-muted">{status}</p>}
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(submitting) => (
              <Button type="submit" variant="primary" fullWidth isPending={submitting}>
                {register ? "Create account" : "Sign in"}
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
              setStatus(undefined);
              setRegister(!register);
            }}>
            {register ? "Back to sign in" : "Create an account"}
          </button>
        </Card.Footer>
      )}
    </Card>
  );
}
