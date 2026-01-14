"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Card, CardContent } from "@/components/ui/card";
import { useCurrentUser } from "@/hooks/use-mock-data";
import { completeOnboarding } from "@/lib/auth-mock";
import { toast } from "sonner";

export default function OnboardingNutricionistaPage() {
  const router = useRouter();
  const { user } = useCurrentUser();
  const [copied, setCopied] = useState(false);

  const code = user?.nutritionistCode || "NTR-A9F2KQ";

  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success("Código copiado al portapapeles");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleContinue = () => {
    completeOnboarding();
    toast.success("¡Bienvenido a NutriTrack!");
    router.push("/dashboard");
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-neutral-50 py-12">
      <Container className="w-full max-w-2xl">
        <div className="rounded-lg bg-white p-8 shadow-lg">
          <div className="text-center">
            <h1 className="mb-2 text-3xl font-bold text-neutral-900">
              ¡Bienvenido a NutriTrack!
            </h1>
            <p className="mb-8 text-neutral-500">
              Tu código único de vinculación
            </p>
          </div>

          {/* Code display */}
          <Card className="mb-6 bg-primary-50">
            <CardContent className="p-8">
              <div className="text-center">
                <p className="mb-4 text-sm font-medium text-neutral-800">
                  Comparte este código con tus pacientes
                </p>
                <div className="mb-4 inline-block rounded-lg border-2 border-primary-200 bg-white px-8 py-4">
                  <code className="font-mono text-4xl font-bold text-primary-700">
                    {code}
                  </code>
                </div>
                <Button
                  variant="outline"
                  onClick={handleCopyCode}
                  className="gap-2"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copiar código
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Info message */}
          <div className="mb-6 rounded-lg bg-neutral-50 p-4">
            <p className="text-sm text-neutral-600">
              Comparte este código con tus pacientes para que se vinculen
              contigo. Cada paciente necesitará ingresar este código durante su
              registro.
            </p>
          </div>

          {/* Continue button */}
          <Button onClick={handleContinue} size="lg" className="w-full">
            Continuar al Dashboard
          </Button>
        </div>
      </Container>
    </div>
  );
}

