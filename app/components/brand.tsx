import { GraduationCap } from "lucide-react";
import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 text-base font-semibold">
      <span className="grid size-9 place-items-center rounded-lg bg-accent text-accent-foreground">
        <GraduationCap size={21} aria-hidden="true" />
      </span>
      SchoolSoft
    </Link>
  );
}
