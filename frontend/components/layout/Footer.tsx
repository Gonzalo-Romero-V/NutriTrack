import Link from "next/link";
import { APP_NAME } from "@/lib/constants";
import { Container } from "@/components/ui/container";
import { FooterLink } from "@/components/ui/footer-link";
import { FooterSection } from "@/components/ui/footer-section";
import { Logo } from "@/components/ui/logo";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-neutral-200 bg-white">
      <Container>
        <div className="pt-8 pb-12 md:pt-10 md:pb-14">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-4 lg:gap-12">
            {/* Brand */}
            <div className="col-span-1 md:col-span-2">
              <Link href="/" className="inline-block mb-3">
                <Logo variant="isologotipo" size="xxl" color="primary" />
              </Link>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-neutral-600">
                Tu compañero inteligente para el seguimiento nutricional y el
                bienestar personal.
              </p>
            </div>

            {/* Links */}
            <FooterSection title="Enlaces">
              <li>
                <FooterLink href="/docs">Documentación</FooterLink>
              </li>
              <li>
                <FooterLink href="/nosotros">Nosotros</FooterLink>
              </li>
            </FooterSection>

            {/* Legal */}
            <FooterSection title="Legal">
              <li>
                <FooterLink href="/terminos">Términos</FooterLink>
              </li>
              <li>
                <FooterLink href="/privacidad">Privacidad</FooterLink>
              </li>
            </FooterSection>
          </div>

          {/* Copyright */}
          <div className="mt-8">
            <p className="text-center text-sm text-neutral-500">
              © {currentYear} {APP_NAME}. Todos los derechos reservados.
            </p>
          </div>
        </div>
      </Container>
    </footer>
  );
}

