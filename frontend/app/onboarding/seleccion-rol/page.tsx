"use client";

import { useRouter } from "next/navigation";
import { User, UserCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { setUserRole } from "@/lib/auth-mock";
import { useCurrentUser } from "@/hooks/use-mock-data";
import { mockDataAPI } from "@/lib/mock-data";
import { toast } from "sonner";

export default function SeleccionRolPage() {
  const router = useRouter();
  const { user, updateUser } = useCurrentUser();

  const handleRoleSelection = async (role: "PATIENT" | "NUTRITIONIST") => {
    if (!user) {
      toast.error("Error: Usuario no encontrado");
      router.push("/auth/signin");
      return;
    }

    try {
      await setUserRole(user.id, role);
      // Get updated user from API
      const updatedUser = await mockDataAPI.getCurrentUser();
      if (updatedUser) {
        updateUser(updatedUser);
      }

      toast.success(`Rol seleccionado: ${role === "PATIENT" ? "Paciente" : "Nutricionista"}`);

      // Redirect to appropriate onboarding
      if (role === "PATIENT") {
        router.push("/onboarding/paciente");
      } else {
        router.push("/onboarding/nutricionista");
      }
    } catch (error) {
      toast.error("Error al seleccionar rol");
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-neutral-50 py-12">
      <Container className="w-full max-w-4xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-neutral-900">
            ¿Cómo quieres usar NutriTrack?
          </h1>
          <p className="mt-2 text-neutral-500">
            Selecciona tu rol para continuar
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Patient Card */}
          <Card
            className="cursor-pointer transition-all hover:border-primary-500 hover:shadow-lg"
            onClick={() => handleRoleSelection("PATIENT")}
          >
            <CardHeader>
              <div className="mb-4 flex justify-center">
                <div className="rounded-full bg-primary-100 p-4">
                  <User className="h-8 w-8 text-primary-600" />
                </div>
              </div>
              <CardTitle className="text-center">Soy Paciente</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-center text-sm text-neutral-600">
                Registra tus datos nutricionales y recibe recomendaciones
                personalizadas
              </p>
              <Button
                variant="outline"
                className="w-full"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRoleSelection("PATIENT");
                }}
              >
                Seleccionar
              </Button>
            </CardContent>
          </Card>

          {/* Nutritionist Card */}
          <Card
            className="cursor-pointer transition-all hover:border-primary-500 hover:shadow-lg"
            onClick={() => handleRoleSelection("NUTRITIONIST")}
          >
            <CardHeader>
              <div className="mb-4 flex justify-center">
                <div className="rounded-full bg-primary-100 p-4">
                  <UserCheck className="h-8 w-8 text-primary-600" />
                </div>
              </div>
              <CardTitle className="text-center">Soy Nutricionista</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-center text-sm text-neutral-600">
                Supervisa y guía a tus pacientes en su seguimiento nutricional
              </p>
              <Button
                variant="outline"
                className="w-full"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRoleSelection("NUTRITIONIST");
                }}
              >
                Seleccionar
              </Button>
            </CardContent>
          </Card>
        </div>
      </Container>
    </div>
  );
}

