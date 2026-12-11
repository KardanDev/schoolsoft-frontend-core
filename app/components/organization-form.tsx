"use client";

import { useForm } from "@tanstack/react-form";
import { Button, FieldError, Input, Label, TextField } from "@heroui/react";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAction } from "next-safe-action/hooks";
import { organizationInput } from "@/lib/contracts";
import { messages, type Locale } from "@/lib/i18n";
import { createOrganization } from "../actions";

export function OrganizationForm({ locale }: { locale: Locale }) {
  const text = messages[locale].workspace;
  const router = useRouter();
  const action = useAction(createOrganization);
  const [error, setError] = useState<string>();
  const form = useForm({
    defaultValues: { name: "", slug: "" },
    async onSubmit({ value }) {
      setError(undefined);
      const result = await action.executeAsync(value);
      if (result?.data && "slug" in result.data && result.data.slug) {
        router.push(`/org/${result.data.slug}`);
      } else {
        setError(locale === "en" ? result?.data?.error ?? result?.serverError ?? text.createOrganizationError : text.createOrganizationError);
      }
    },
  });

  return (
    <form className="grid gap-4" onSubmit={(event) => {
      event.preventDefault();
      void form.handleSubmit();
    }}>
      <form.Field name="name" validators={{ onSubmit: organizationInput.shape.name }}>
        {(field) => (
          <TextField name={field.name} value={field.state.value} onChange={field.handleChange}
            isInvalid={field.state.meta.errors.length > 0} isRequired>
            <Label>{text.organizationName}</Label>
            <Input />
            <FieldError>{text.organizationNameError}</FieldError>
          </TextField>
        )}
      </form.Field>
      <form.Field name="slug" validators={{ onSubmit: organizationInput.shape.slug }}>
        {(field) => (
          <TextField name={field.name} value={field.state.value} onChange={field.handleChange}
            isInvalid={field.state.meta.errors.length > 0} isRequired>
            <Label>{text.organizationSlug}</Label>
            <Input autoCapitalize="none" spellCheck={false} />
            <FieldError>{text.organizationSlugError}</FieldError>
          </TextField>
        )}
      </form.Field>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" variant="primary" className="justify-self-start" isPending={action.isPending}>
        <Plus size={16} aria-hidden="true" /> {text.createOrganization}
      </Button>
    </form>
  );
}
