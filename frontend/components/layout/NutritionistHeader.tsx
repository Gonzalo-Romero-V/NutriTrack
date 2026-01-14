"use client";

import { Copy, LogOut } from "lucide-react";
import { LogoCombined } from "@/components/ui/logo-combined";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { signOut } from "@/lib/auth-mock";

interface NutritionistHeaderProps {
  code: string;
}

export function NutritionistHeader({ code }: NutritionistHeaderProps) {
  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    toast.success("Código copiado al portapapeles");
  };

  const handleLogout = async () => {
    await signOut();
    if (typeof window !== "undefined") {
      window.location.href = "/auth/signin";
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-neutral-200 bg-white shadow-sm">
      <div className="flex h-16 items-center justify-between px-6">
        {/* Logo */}
        <div className="flex items-center">
          <LogoCombined size="sm" color="primary" />
        </div>

        {/* Code */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg bg-primary-50 px-4 py-2">
            <span className="text-sm font-medium text-neutral-800">
              Mi código:
            </span>
            <code className="font-mono text-lg font-bold text-primary-700">
              {code}
            </code>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handleCopyCode}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>

          {/* Logout */}
          <Button variant="ghost" onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            Cerrar sesión
          </Button>
        </div>
      </div>
    </header>
  );
}

