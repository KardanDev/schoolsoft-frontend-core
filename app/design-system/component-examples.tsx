"use client";

import { useForm } from "@tanstack/react-form";
import { Button, Card, FieldError, Input, Label, Modal, Skeleton, Table, Tabs, TextField, Toast, toast } from "@heroui/react";
import { Inbox } from "lucide-react";
import type { SchoolBrand } from "@/lib/school-brand";
import { SchoolBrandScope, SchoolMark } from "../components/school-brand";

const northview: SchoolBrand = {
  accent: "#174d43",
  logoPath: "/school-logos/northview.png",
};

const staff = [
  { name: "Alex Carter", role: "Principal", status: "Active" },
  { name: "Jamie Silva", role: "School administrator", status: "Invited" },
];

function ExampleForm() {
  const form = useForm({
    defaultValues: { name: "" },
    onSubmit: () => { toast.success("Sample saved"); },
  });

  return (
    <form noValidate className="grid gap-4" onSubmit={(event) => {
      event.preventDefault();
      void form.handleSubmit();
    }}>
      <form.Field name="name" validators={{
        onSubmit: ({ value }) => value.trim().length < 2 ? "Enter at least two characters." : undefined,
      }}>
        {(field) => (
          <TextField name={field.name} value={field.state.value} onChange={field.handleChange}
            onBlur={field.handleBlur} isRequired isInvalid={!field.state.meta.isValid}>
            <Label className="text-foreground">Display name</Label>
            <Input placeholder="Alex Carter" />
            <FieldError className="text-foreground">
              <span role="alert">{field.state.meta.errors[0]}</span>
            </FieldError>
          </TextField>
        )}
      </form.Field>
      <Button type="submit" variant="primary" className="justify-self-start">Save sample</Button>
    </form>
  );
}

function StaffDirectory() {
  return (
    <Card className="min-w-0 border border-border shadow-none">
      <Card.Header><Card.Title>Staff directory</Card.Title></Card.Header>
      <Card.Content>
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label="Example staff directory">
              <Table.Header>
                <Table.Column isRowHeader>Name</Table.Column>
                <Table.Column>Role</Table.Column>
                <Table.Column>Status</Table.Column>
              </Table.Header>
              <Table.Body items={staff}>
                {(person) => (
                  <Table.Row id={person.name}>
                    <Table.Cell>{person.name}</Table.Cell>
                    <Table.Cell>{person.role}</Table.Cell>
                    <Table.Cell>{person.status}</Table.Cell>
                  </Table.Row>
                )}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </Card.Content>
    </Card>
  );
}

function SchoolExamples({ name, brand }: { name: string; brand?: SchoolBrand }) {
  return (
    <SchoolBrandScope brand={brand} className="grid min-w-0 gap-4">
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4">
        <SchoolMark />
        <h2 className="text-lg font-semibold">{name}</h2>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border border-border shadow-none">
          <Card.Header><Card.Title>Sample form</Card.Title></Card.Header>
          <Card.Content><ExampleForm /></Card.Content>
        </Card>
        <Card className="border border-border shadow-none">
          <Card.Header><Card.Title>Actions and feedback</Card.Title></Card.Header>
          <Card.Content className="flex flex-row flex-wrap items-start gap-2">
            <Modal>
              <Button variant="secondary">Open dialog</Button>
              <Modal.Backdrop>
                <Modal.Container>
                  <Modal.Dialog>
                    <Modal.CloseTrigger aria-label="Close dialog" />
                    <Modal.Header><Modal.Heading>Review sample</Modal.Heading></Modal.Header>
                    <Modal.Body>Check the details before saving a change.</Modal.Body>
                    <Modal.Footer><Button slot="close" variant="secondary">Close</Button></Modal.Footer>
                  </Modal.Dialog>
                </Modal.Container>
              </Modal.Backdrop>
            </Modal>
            <Button variant="outline" onPress={() => toast.success("Preview updated")}>Show toast</Button>
            <Button variant="tertiary" isDisabled>Unavailable</Button>
          </Card.Content>
        </Card>
      </div>
      <StaffDirectory />
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="border border-border shadow-none">
          <Card.Header><Card.Title>Empty state</Card.Title></Card.Header>
          <Card.Content className="flex flex-row items-center gap-3">
            <Inbox size={20} aria-hidden="true" />
            <p>No staff invitations yet.</p>
          </Card.Content>
        </Card>
        <Card className="border border-border shadow-none">
          <Card.Header><Card.Title>Loading state</Card.Title></Card.Header>
          <Card.Content>
            <div role="status">
              <span className="sr-only">Loading staff</span>
              <div aria-hidden="true" className="grid gap-2">
                <Skeleton className="h-3 w-4/5 rounded-full motion-reduce:animate-none" />
                <Skeleton className="h-3 w-3/5 rounded-full motion-reduce:animate-none" />
              </div>
            </div>
          </Card.Content>
        </Card>
      </div>
    </SchoolBrandScope>
  );
}

export function ComponentExamples() {
  return (
    <>
      <Toast.Provider placement="bottom end" />
      <Tabs defaultSelectedKey="default">
        <Tabs.ListContainer>
          <Tabs.List aria-label="Theme preview">
            <Tabs.Tab id="default">Default theme<Tabs.Indicator /></Tabs.Tab>
            <Tabs.Tab id="northview">Northview School<Tabs.Indicator /></Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>
        <Tabs.Panel id="default" className="pt-4"><SchoolExamples name="SchoolSoft" /></Tabs.Panel>
        <Tabs.Panel id="northview" className="pt-4"><SchoolExamples name="Northview School" brand={northview} /></Tabs.Panel>
      </Tabs>
    </>
  );
}
