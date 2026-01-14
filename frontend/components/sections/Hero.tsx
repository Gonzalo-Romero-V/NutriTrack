import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-white py-20 sm:py-32">
      <Container>
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl md:text-6xl">
            Bienvenido a{" "}
            <span className="text-primary-500">NutriTrack</span>
          </h1>
          <p className="mt-6 text-lg leading-8 text-neutral-600 sm:text-xl">
            Tu compañero inteligente para el seguimiento nutricional y el
            bienestar personal. Monitorea tu salud de forma sencilla y efectiva.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button asChild size="lg" className="gap-2">
              <Link href="/auth/signin">
                Comenzar ahora
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="gap-2 border-primary-500 text-primary-500 hover:bg-primary-50 hover:text-primary-600"
            >
              <Link href="/docs">
                <BookOpen className="h-4 w-4" />
                Saber más
              </Link>
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}

