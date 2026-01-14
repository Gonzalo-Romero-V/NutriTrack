import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FooterLinkProps {
  href: string;
  children: ReactNode;
  className?: string;
}

export function FooterLink({ href, children, className }: FooterLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "text-sm text-neutral-600 transition-colors hover:text-primary-500",
        className
      )}
    >
      {children}
    </Link>
  );
}

