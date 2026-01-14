import Link from "next/link";
import { LogIn, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NavLink } from "@/components/ui/nav-link";
import { Container } from "@/components/ui/container";
import { LogoCombined } from "@/components/ui/logo-combined";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-neutral-200 bg-white shadow-sm">
      <Container>
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <div className="flex items-center">
            <LogoCombined size="md" color="primary" priority />
          </div>

          {/* Navigation */}
          <nav className="hidden items-center gap-8 md:flex">
            <NavLink href="/docs">Documentación</NavLink>
            <NavLink href="/nosotros">Nosotros</NavLink>
          </nav>

          {/* Auth Actions */}
          <div className="flex items-center gap-2.5">
            <Button
              variant="ghost"
              asChild
              className="gap-2 text-primary-500 hover:text-primary-600 hover:bg-primary-50"
            >
              <Link href="/auth/signin">
                <LogIn className="h-4 w-4" />
                <span className="hidden sm:inline">Inicio de sesión</span>
              </Link>
            </Button>
            <Button asChild className="gap-2">
              <Link href="/auth/signin">
                <UserPlus className="h-4 w-4" />
                <span className="hidden sm:inline">Registro</span>
              </Link>
            </Button>
          </div>
        </div>
      </Container>
    </header>
  );
}

