import { GraduationCap } from "lucide-react";
import type { ReactNode } from "react";
import { schoolBrandStyle, type SchoolBrand } from "@/lib/school-brand";

export function SchoolBrandScope({
  brand,
  children,
  className,
}: {
  brand?: SchoolBrand;
  children: ReactNode;
  className?: string;
}) {
  return <div className={className} style={schoolBrandStyle(brand)}>{children}</div>;
}

export function SchoolMark() {
  return (
    <span className="school-mark grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground" aria-hidden="true">
      <GraduationCap size={22} />
    </span>
  );
}
