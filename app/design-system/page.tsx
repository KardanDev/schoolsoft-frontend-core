import type { Metadata } from "next";
import { Brand } from "../components/brand";
import { ComponentExamples } from "./component-examples";

export const metadata: Metadata = {
  title: "Component library",
  robots: { index: false, follow: false },
};

export default function DesignSystemPage() {
  return (
    <div className="component-reference min-h-dvh bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl items-center px-5 py-4 sm:px-8">
          <Brand />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 pt-8 pb-14 sm:px-8 sm:pt-12">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Component library</h1>
        <p className="mt-2 mb-7 max-w-prose text-muted">
          Switch between the default theme and an example school brand.
        </p>
        <ComponentExamples />
      </main>
    </div>
  );
}
