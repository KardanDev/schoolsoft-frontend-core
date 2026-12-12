import { GraduationCap } from "lucide-react";
import Link from "next/link";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 rounded-lg text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus">
      <span className="grid size-9 place-items-center rounded-lg bg-accent text-accent-foreground">
        <GraduationCap size={21} aria-hidden="true" />
      </span>
      SchoolSoft
    </Link>
  );
}
