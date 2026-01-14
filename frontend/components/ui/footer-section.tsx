import type { ReactNode } from "react";

interface FooterSectionProps {
  title: string;
  children: ReactNode;
}

export function FooterSection({ title, children }: FooterSectionProps) {
  return (
    <div>
      <h4 className="text-sm font-semibold text-neutral-900 mb-4">{title}</h4>
      <ul className="space-y-3">{children}</ul>
    </div>
  );
}

