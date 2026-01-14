"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Scale,
  Camera,
  MessageSquare,
  User,
  LogOut,
} from "lucide-react";
import { LogoCombined } from "@/components/ui/logo-combined";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { signOut } from "@/lib/auth-mock";

const navigationItems = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    href: "/dashboard/registrar-medidas",
    label: "Registrar medidas",
    icon: Scale,
  },
  {
    href: "/dashboard/registrar-alimentacion",
    label: "Registrar alimentación",
    icon: Camera,
  },
  {
    href: "/dashboard/recomendaciones",
    label: "Recomendaciones",
    icon: MessageSquare,
  },
  {
    href: "/dashboard/perfil",
    label: "Perfil",
    icon: User,
  },
];

export function Sidebar() {
  const pathname = usePathname();

  const handleLogout = async () => {
    await signOut();
    if (typeof window !== "undefined") {
      window.location.href = "/auth/signin";
    }
  };

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r border-neutral-200 bg-neutral-50">
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-16 items-center border-b border-neutral-200 px-6">
          <LogoCombined size="sm" color="primary" />
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-3 py-4">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary-50 text-primary-600"
                    : "text-neutral-800 hover:bg-neutral-100 hover:text-neutral-900"
                )}
              >
                <Icon className="h-5 w-5" />
                {item.label}
                {isActive && (
                  <div className="ml-auto h-1 w-1 rounded-full bg-primary-500" />
                )}
              </Link>
            );
          })}
        </nav>

        <Separator />

        {/* Logout */}
        <div className="p-3">
          <Button
            variant="ghost"
            className="w-full justify-start gap-3"
            onClick={handleLogout}
          >
            <LogOut className="h-5 w-5" />
            Cerrar sesión
          </Button>
        </div>
      </div>
    </aside>
  );
}

