import Link from "next/link";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

type LogoCombinedSize = "sm" | "md" | "lg";
type LogoCombinedColor = "primary" | "neutral" | "white";

interface LogoCombinedProps {
  size?: LogoCombinedSize;
  color?: LogoCombinedColor;
  className?: string;
  priority?: boolean;
  asLink?: boolean;
  href?: string;
}

const sizeMap: Record<LogoCombinedSize, { isotipo: "sm" | "md" | "lg"; logotipo: "sm" | "md" | "lg"; gap: string }> = {
  sm: { isotipo: "md", logotipo: "sm", gap: "gap-2.5" }, // Isotipo más grande que logotipo
  md: { isotipo: "lg", logotipo: "md", gap: "gap-3" }, // Isotipo más grande que logotipo
  lg: { isotipo: "lg", logotipo: "lg", gap: "gap-3.5" },
};

export function LogoCombined({
  size = "md",
  color = "primary",
  className,
  priority = false,
  asLink = true,
  href = "/",
}: LogoCombinedProps) {
  const sizeConfig = sizeMap[size];

  const content = (
    <div className={cn("flex items-center", sizeConfig.gap, className)}>
      <div className="flex items-center">
        <Logo variant="isotipo" size={sizeConfig.isotipo} color={color} priority={priority} />
      </div>
      <div className="flex items-center">
        <Logo variant="logotipo" size={sizeConfig.logotipo} color={color} />
      </div>
    </div>
  );

  if (asLink) {
    return (
      <Link href={href} className="inline-block transition-opacity hover:opacity-80">
        {content}
      </Link>
    );
  }

  return content;
}

