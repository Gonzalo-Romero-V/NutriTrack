"use client";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrentUser } from "@/hooks/use-mock-data";

export default function PerfilPage() {
  const { user } = useCurrentUser();
  const patientData = user?.patientData;

  if (!patientData) {
    return (
      <DashboardLayout>
        <div>Error: Datos del paciente no encontrados</div>
      </DashboardLayout>
    );
  }

  const genderLabel =
    patientData.gender === "MALE"
      ? "Masculino"
      : patientData.gender === "FEMALE"
      ? "Femenino"
      : "Otro";

  return (
    <DashboardLayout>
      <DashboardHeader title="Mi perfil" subtitle="Información personal" />

      <div className="mx-auto max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Información personal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-neutral-600">
                Nombres
              </label>
              <p className="mt-1 text-neutral-900">{patientData.name}</p>
            </div>

            <div>
              <label className="text-sm font-medium text-neutral-600">
                Email
              </label>
              <p className="mt-1 text-neutral-900">{user?.email}</p>
            </div>

            <div>
              <label className="text-sm font-medium text-neutral-600">
                Edad
              </label>
              <p className="mt-1 text-neutral-900">{patientData.age} años</p>
            </div>

            <div>
              <label className="text-sm font-medium text-neutral-600">
                Sexo
              </label>
              <p className="mt-1 text-neutral-900">{genderLabel}</p>
            </div>

            <div>
              <label className="text-sm font-medium text-neutral-600">
                Talla
              </label>
              <p className="mt-1 text-neutral-900">{patientData.height} cm</p>
            </div>

            <div>
              <label className="text-sm font-medium text-neutral-600">
                Peso inicial
              </label>
              <p className="mt-1 text-neutral-900">
                {patientData.initialWeight} kg
              </p>
            </div>

            <div>
              <label className="text-sm font-medium text-neutral-600">
                Nutricionista vinculado
              </label>
              <p className="mt-1 text-neutral-900">
                {patientData.nutritionistId
                  ? `Nutricionista ID: ${patientData.nutritionistId}`
                  : "No vinculado"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}

