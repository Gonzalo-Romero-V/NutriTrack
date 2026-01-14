"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { FormInput } from "@/components/forms/FormInput";
import { FormSelect } from "@/components/forms/FormSelect";
import { ProgressIndicator } from "@/components/forms/ProgressIndicator";
import { useCurrentUser } from "@/hooks/use-mock-data";
import { mockDataAPI } from "@/lib/mock-data";
import { completeOnboarding } from "@/lib/auth-mock";
import { toast } from "sonner";

const step1Schema = z.object({
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
  age: z
    .number()
    .min(1, "La edad debe ser mayor a 0")
    .max(120, "La edad debe ser menor a 120"),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  height: z
    .number()
    .min(50, "La talla debe ser mayor a 50 cm")
    .max(250, "La talla debe ser menor a 250 cm"),
  initialWeight: z
    .number()
    .min(20, "El peso debe ser mayor a 20 kg")
    .max(300, "El peso debe ser menor a 300 kg"),
});

const step2Schema = z.object({
  nutritionistCode: z
    .string()
    .regex(
      /^NTR-[A-Z0-9]{6}$/,
      "El código debe tener el formato NTR-XXXXXX"
    ),
});

type Step1FormData = z.infer<typeof step1Schema>;
type Step2FormData = z.infer<typeof step2Schema>;

export default function OnboardingPacientePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const step = parseInt(searchParams.get("step") || "1");
  const { user, updateUser } = useCurrentUser();

  const step1Form = useForm<Step1FormData>({
    resolver: zodResolver(step1Schema),
  });

  const step2Form = useForm<Step2FormData>({
    resolver: zodResolver(step2Schema),
  });

  const onStep1Submit = async (data: Step1FormData) => {
    if (!user) {
      toast.error("Error: Usuario no encontrado");
      return;
    }

    try {
      // Create patient profile in backend
      const updatedUser = await mockDataAPI.createPatient({
        name: data.name,
        age: data.age,
        gender: data.gender,
        height: data.height,
        initialWeight: data.initialWeight,
      });

      updateUser(updatedUser);
      router.push("/onboarding/paciente?step=2");
    } catch (error) {
      toast.error("Error al crear el perfil. Intenta nuevamente.");
      console.error("Error creating patient:", error);
    }
  };

  const onStep2Submit = async (data: Step2FormData) => {
    if (!user) {
      toast.error("Error: Usuario no encontrado");
      return;
    }

    try {
      // Validate nutritionist code (this will link if valid)
      const nutritionist = await mockDataAPI.getNutritionistByCode(
        data.nutritionistCode
      );
      if (!nutritionist) {
        step2Form.setError("nutritionistCode", {
          type: "manual",
          message: "Este código no existe. Verifica con tu nutricionista",
        });
        return;
      }

      // Get updated user from API after linking
      const updatedUser = await mockDataAPI.getCurrentUser();
      if (updatedUser) {
        updateUser(updatedUser);
      }

      completeOnboarding();

      toast.success("¡Vinculación exitosa! Redirigiendo...");
      setTimeout(() => {
        router.push("/dashboard");
      }, 1000);
    } catch (error) {
      step2Form.setError("nutritionistCode", {
        type: "manual",
        message: "Error al vincular nutricionista. Verifica el código.",
      });
    }
  };

  if (step === 1) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-neutral-50 py-12">
        <Container className="w-full max-w-2xl">
          <ProgressIndicator
            currentStep={1}
            totalSteps={2}
            labels={["Datos personales", "Código nutricionista"]}
          />

          <div className="rounded-lg bg-white p-8 shadow-lg">
            <h1 className="mb-2 text-2xl font-bold text-neutral-900">
              Cuéntanos sobre ti
            </h1>
            <p className="mb-6 text-neutral-500">
              Necesitamos algunos datos básicos para comenzar
            </p>

            <form
              onSubmit={step1Form.handleSubmit(onStep1Submit)}
              className="space-y-6"
            >
              <FormInput
                label="Nombres completos"
                placeholder="Ej: María González"
                {...step1Form.register("name")}
                error={step1Form.formState.errors.name?.message}
              />

              <FormInput
                label="Edad"
                type="number"
                placeholder="Ej: 28"
                {...step1Form.register("age", { valueAsNumber: true })}
                error={step1Form.formState.errors.age?.message}
              />

              <FormSelect
                label="Sexo"
                value={step1Form.watch("gender")}
                onValueChange={(value) =>
                  step1Form.setValue("gender", value as "MALE" | "FEMALE" | "OTHER")
                }
                options={[
                  { value: "MALE", label: "Masculino" },
                  { value: "FEMALE", label: "Femenino" },
                  { value: "OTHER", label: "Otro" },
                ]}
                error={step1Form.formState.errors.gender?.message}
              />

              <FormInput
                label="Talla (cm)"
                type="number"
                placeholder="Ej: 165"
                helperText="Tu altura en centímetros"
                {...step1Form.register("height", { valueAsNumber: true })}
                error={step1Form.formState.errors.height?.message}
              />

              <FormInput
                label="Peso inicial (kg)"
                type="number"
                step="0.1"
                placeholder="Ej: 70.5"
                helperText="Tu peso actual en kilogramos"
                {...step1Form.register("initialWeight", {
                  valueAsNumber: true,
                })}
                error={step1Form.formState.errors.initialWeight?.message}
              />

              <div className="flex justify-end">
                <Button type="submit" size="lg">
                  Siguiente
                </Button>
              </div>
            </form>
          </div>
        </Container>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-neutral-50 py-12">
      <Container className="w-full max-w-2xl">
        <ProgressIndicator
          currentStep={2}
          totalSteps={2}
          labels={["Datos personales", "Código nutricionista"]}
        />

        <div className="rounded-lg bg-white p-8 shadow-lg">
          <h1 className="mb-2 text-2xl font-bold text-neutral-900">
            Vincula con tu nutricionista
          </h1>
          <p className="mb-6 text-neutral-500">
            Ingresa el código único que te proporcionó tu nutricionista
          </p>

          <form
            onSubmit={step2Form.handleSubmit(onStep2Submit)}
            className="space-y-6"
          >
            <FormInput
              label="Código único"
              placeholder="NTR-XXXXXX"
              helperText="Solicita este código a tu nutricionista. Tiene el formato NTR-XXXXXX"
              {...step2Form.register("nutritionistCode")}
              error={step2Form.formState.errors.nutritionistCode?.message}
            />

            <div className="flex justify-between">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/onboarding/paciente?step=1")}
              >
                Atrás
              </Button>
              <Button type="submit" size="lg">
                Vincular y continuar
              </Button>
            </div>
          </form>
        </div>
      </Container>
    </div>
  );
}

