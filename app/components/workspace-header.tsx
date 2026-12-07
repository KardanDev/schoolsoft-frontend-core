import { Brand } from "./brand";
import { SignOut } from "./sign-out";

export function WorkspaceHeader({ name }: { name: string }) {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-8">
        <Brand />
        <div className="flex items-center gap-3">
          <span className="hidden max-w-52 truncate text-sm font-medium sm:inline">{name}</span>
          <SignOut />
        </div>
      </div>
    </header>
  );
}
