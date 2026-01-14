import Image from "next/image";
import { cn } from "@/lib/utils";
import {
  APP_LOGO_LOGOTIPO,
  APP_LOGO_ISOTIPO,
  APP_LOGO_ISOLOGOTIPO,
  APP_LOGO_LOGOTIPO_PRIMARY,
  APP_LOGO_ISOTIPO_PRIMARY,
  APP_LOGO_ISOLOGOTIPO_PRIMARY,
  APP_LOGO_LOGOTIPO_NEUTRAL,
  APP_LOGO_ISOTIPO_NEUTRAL,
  APP_LOGO_ISOLOGOTIPO_NEUTRAL,
} from "@/lib/constants";

type LogoVariant = "logotipo" | "isotipo" | "isologotipo";
type LogoSize = "sm" | "md" | "lg" | "xl" | "xxl";
type LogoColor = "primary" | "neutral" | "white";

interface LogoProps {
  variant?: LogoVariant;
  size?: LogoSize;
  color?: LogoColor;
  className?: string;
  priority?: boolean;
}

// Función para obtener la ruta del logo según variante y color
function getLogoPath(variant: LogoVariant, color: LogoColor): string {
  if (color === "primary") {
    const primaryPaths: Record<LogoVariant, string> = {
      logotipo: APP_LOGO_LOGOTIPO_PRIMARY,
      isotipo: APP_LOGO_ISOTIPO_PRIMARY,
      isologotipo: APP_LOGO_ISOLOGOTIPO_PRIMARY,
    };
    return primaryPaths[variant];
  }
  
  if (color === "neutral") {
    const neutralPaths: Record<LogoVariant, string> = {
      logotipo: APP_LOGO_LOGOTIPO_NEUTRAL,
      isotipo: APP_LOGO_ISOTIPO_NEUTRAL,
      isologotipo: APP_LOGO_ISOLOGOTIPO_NEUTRAL,
    };
    return neutralPaths[variant];
  }
  
  // white - usar originales
  const whitePaths: Record<LogoVariant, string> = {
    logotipo: APP_LOGO_LOGOTIPO,
    isotipo: APP_LOGO_ISOTIPO,
    isologotipo: APP_LOGO_ISOLOGOTIPO,
  };
  return whitePaths[variant];
}

const sizeClasses: Record<LogoSize, { width: number; height: number; className: string }> = {
  sm: { width: 100, height: 30, className: "h-6 w-auto" },
  md: { width: 140, height: 40, className: "h-8 w-auto" },
  lg: { width: 180, height: 50, className: "h-12 w-auto" },
  xl: { width: 300, height: 90, className: "h-[4.5rem] w-auto" }, // Para footer isologotipo (3x sm = 18 * 4px = 72px = 4.5rem)
  xxl: { width: 450, height: 135, className: "h-[8.5rem] w-auto" }, // Para footer isologotipo aún más grande
};

export function Logo({
  variant = "isologotipo",
  size = "md",
  color = "primary",
  className,
  priority = false,
}: LogoProps) {
  const logoPath = getLogoPath(variant, color);
  const sizeConfig = sizeClasses[size];

  return (
    <div className={cn("relative inline-block", className)}>
      <Image
        src={logoPath}
        alt={`${variant} NutriTrack`}
        width={sizeConfig.width}
        height={sizeConfig.height}
        priority={priority}
        className={cn(sizeConfig.className, "transition-opacity hover:opacity-80")}
      />
    </div>
  );
}

