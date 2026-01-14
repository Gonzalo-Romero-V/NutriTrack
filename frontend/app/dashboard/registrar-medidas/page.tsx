"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { FormInput } from "@/components/forms/FormInput";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCurrentUser } from "@/hooks/use-mock-data";
import { useWeightRecords } from "@/hooks/use-mock-data";
import { toast } from "sonner";

const formSchema = z.object({
  weight: z
    .number()
    .min(20, "El peso debe ser mayor a 20 kg")
    .max(300, "El peso debe ser menor a 300 kg"),
  height: z
    .number()
    .min(50, "La talla debe ser mayor a 50 cm")
    .max(250, "La talla debe ser menor a 250 cm")
    .optional(),
  date: z.string(),
});

type FormData = z.infer<typeof formSchema>;

export default function RegistrarMedidasPage() {
  const router = useRouter();
  const { user } = useCurrentUser();
  const { addRecord, getRecordByDate, records, loading: recordsLoading } = useWeightRecords(user?.id);
  const [isEditing, setIsEditing] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      // Use UTC to ensure consistent date regardless of timezone
      date: (() => {
        const now = new Date();
        const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
        return format(todayUTC, "yyyy-MM-dd");
      })(),
    },
  });

  const selectedDate = form.watch("date");

  // Load existing record when date changes
  useEffect(() => {
    if (!selectedDate || recordsLoading) return;

    const existingRecord = getRecordByDate(selectedDate);
    
    if (existingRecord) {
      // Load existing data into form
      form.setValue("weight", existingRecord.weight);
      form.setValue("height", existingRecord.height);
      setIsEditing(true);
    } else {
      setIsEditing(false);
    }
  }, [selectedDate, recordsLoading, getRecordByDate]);

  const onSubmit = async (data: FormData) => {
    if (!user?.id) {
      toast.error("Error: Usuario no encontrado");
      return;
    }

    try {
      await addRecord({
        date: data.date,
        weight: data.weight,
        height: data.height,
      });

      const successMessage = isEditing 
        ? "Datos actualizados correctamente" 
        : "Datos guardados correctamente";
      toast.success(successMessage);
      
      setTimeout(() => {
        router.push("/dashboard");
      }, 1000);
    } catch (error) {
      toast.error("Error al guardar los datos");
    }
  };

  return (
    <DashboardLayout>
      <DashboardHeader
        title="Registrar medidas"
        subtitle="Actualiza tu peso y talla"
      />

      <div className="mx-auto max-w-2xl">
        {isEditing && (
          <div className="mb-4 rounded-lg border border-primary-200 bg-primary-50 p-4">
            <div className="flex items-center gap-2">
              <Badge variant="default" className="bg-primary-600">
                Editando
              </Badge>
              <p className="text-sm text-neutral-700">
                Ya existe un registro para esta fecha. Los datos se actualizarán.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormInput
            label="Peso (kg)"
            type="number"
            step="0.1"
            placeholder="Ej: 72.5"
            helperText="Tu peso actual"
            {...form.register("weight", { valueAsNumber: true })}
            error={form.formState.errors.weight?.message}
          />

          <FormInput
            label="Talla (cm)"
            type="number"
            placeholder="Ej: 165"
            helperText={isEditing ? "Opcional. Actualiza si ha cambiado" : "Opcional. Solo si ha cambiado"}
            {...form.register("height", {
              valueAsNumber: true,
            })}
            error={form.formState.errors.height?.message}
          />

          <FormInput
            label="Fecha"
            type="date"
            max={(() => {
              const now = new Date();
              const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
              return format(todayUTC, "yyyy-MM-dd");
            })()}
            {...form.register("date")}
            error={form.formState.errors.date?.message}
          />

          <div className="flex justify-between">
            <Button
              type="button"
              variant="ghost"
              onClick={() => router.push("/dashboard")}
            >
              Cancelar
            </Button>
            <Button type="submit">
              {isEditing ? "Actualizar" : "Guardar"}
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}

