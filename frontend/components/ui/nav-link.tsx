import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface NavLinkProps {
  href: string;
  children: ReactNode;
  className?: string;
}

export function NavLink({ href, children, className }: NavLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "text-sm font-medium text-neutral-600 transition-colors hover:text-primary-500",
        className
      )}
    >
      {children}
    </Link>
  );
}

