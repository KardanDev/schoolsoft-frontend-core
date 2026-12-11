"use client";

import { Alert, Button, Description, FieldError, Form, Input, InputGroup, Label, Spinner, TextField } from "@heroui/react";
import { useForm } from "@tanstack/react-form";
import { Eye, EyeOff } from "lucide-react";
import { useRef, useState } from "react";
import { principalActivationInput, principalActivationSchoolPath } from "@/lib/contracts";
import { messages, type Locale } from "@/lib/i18n";

export type ActivationOutcome = { kind: "invalid" | "conflict" } | { kind: "success"; schoolPath: string };
type SubmitError = "invalidDetailsSubmitted" | "rateLimited" | "unavailable";

export function PrincipalActivationForm({ locale, token, onOutcome }: {
  locale: Locale;
  token: string;
  onOutcome: (outcome: ActivationOutcome) => void;
}) {
  const { activation: text, auth } = messages[locale];
  const formElement = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<SubmitError>();
  const form = useForm({
    defaultValues: { name: "", password: "", confirmation: "" },
    onSubmitInvalid({ formApi }) {
      setError(undefined);
      const { fields } = formApi.getAllErrors();
      const firstInvalid = (["name", "password", "confirmation"] as const)
        .find((name) => fields[name]?.errors.length);
      if (firstInvalid) {
        const input = formElement.current?.elements.namedItem(firstInvalid);
        if (input instanceof HTMLInputElement) input.focus();
      }
    },
    async onSubmit({ value }) {
      setError(undefined);
      try {
        const response = await fetch("/api/activation/principal", {
          method: "POST",
          credentials: "omit",
          redirect: "error",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ token, name: value.name.trim(), password: value.password }),
        });
        switch (response.status) {
          case 200: {
            const result = await response.json();
            const schoolPath = principalActivationSchoolPath(result?.schoolUrl, window.location.origin);
            if (schoolPath) onOutcome({ kind: "success", schoolPath });
            else setError("unavailable");
            return;
          }
          case 404:
          case 410:
            onOutcome({ kind: "invalid" });
            return;
          case 409:
            onOutcome({ kind: "conflict" });
            return;
          case 400:
            setError("invalidDetailsSubmitted");
            return;
          case 429:
            setError("rateLimited");
            return;
          default:
            setError("unavailable");
        }
      } catch {
        setError("unavailable");
      }
    },
  });

  return (
    <Form ref={formElement} method="post" validationBehavior="aria" className="grid gap-4" onSubmit={(event) => {
      event.preventDefault();
      void form.handleSubmit();
    }}>
      <form.Field name="name" validators={{ onSubmit: principalActivationInput.shape.name }}>
        {(field) => (
          <TextField name={field.name} value={field.state.value} onChange={field.handleChange}
            isInvalid={field.state.meta.errors.length > 0} isRequired>
            <Label>{text.name}</Label>
            <Input autoComplete="name" className="min-h-12 text-base sm:text-sm" />
            <FieldError className="text-foreground">{text.nameError}</FieldError>
          </TextField>
        )}
      </form.Field>
      <form.Field name="password" validators={{ onSubmit: principalActivationInput.shape.password }}>
        {(field) => (
          <ActivationPasswordField name={field.name} label={text.password} value={field.state.value}
            onChange={field.handleChange} showLabel={auth.showPassword} hideLabel={auth.hidePassword}
            hint={text.passwordHint} error={field.state.meta.errors.length ? text.passwordHint : undefined} />
        )}
      </form.Field>
      <form.Field name="confirmation" validators={{
        onSubmit({ value, fieldApi }) {
          if (!value) return text.confirmRequired;
          if (value !== fieldApi.form.getFieldValue("password")) return text.confirmMismatch;
        },
      }}>
        {(field) => (
          <ActivationPasswordField name={field.name} label={text.confirmPassword} value={field.state.value}
            onChange={field.handleChange} showLabel={text.showConfirmation} hideLabel={text.hideConfirmation}
            error={field.state.meta.errors[0]} />
        )}
      </form.Field>
      {error && (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content><Alert.Description className="text-foreground">{text[error]}</Alert.Description></Alert.Content>
        </Alert>
      )}
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(submitting) => (
          <Button type="submit" variant="primary" fullWidth isPending={submitting}
            className="min-h-12 whitespace-normal [--accent-foreground:var(--color-black)]">
            {submitting && <Spinner aria-hidden="true" color="current" size="sm" />}
            {submitting ? text.submitting : text.submit}
          </Button>
        )}
      </form.Subscribe>
    </Form>
  );
}

function ActivationPasswordField({ name, label, value, onChange, showLabel, hideLabel, hint, error }: {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  showLabel: string;
  hideLabel: string;
  hint?: string;
  error?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField name={name} type={visible ? "text" : "password"} value={value} onChange={onChange}
      isRequired isInvalid={Boolean(error)}>
      <Label>{label}</Label>
      <InputGroup className="min-h-12">
        <InputGroup.Input className="min-w-0 text-base sm:text-sm" autoComplete="new-password"
          spellCheck={false} autoCapitalize="none" />
        <InputGroup.Suffix className="shrink-0 border-s-0 px-0.5">
          <Button type="button" variant="ghost" isIconOnly className="size-11 text-foreground"
            aria-label={visible ? hideLabel : showLabel} onPress={() => setVisible(!visible)}>
            {visible ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
          </Button>
        </InputGroup.Suffix>
      </InputGroup>
      {error ? <FieldError className="text-foreground">{error}</FieldError>
        : hint && <Description className="text-foreground">{hint}</Description>}
    </TextField>
  );
}
