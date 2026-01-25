"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { format, subDays } from "date-fns";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { MealPhotoUpload, type MealPhotoWithDescription } from "@/components/forms/MealPhotoUpload";
import { FormTextarea } from "@/components/forms/FormTextarea";
import { FormInput } from "@/components/forms/FormInput";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrentUser } from "@/hooks/use-mock-data";
import { useMealPhotos, usePhysicalActivities } from "@/hooks/use-mock-data";
import { toast } from "sonner";
import { VoiceRecorder } from "@/components/forms/VoiceRecorder";
import { VoiceResult } from "@/components/forms/VoiceResult";

export default function RegistrarAlimentacionPage() {
  const router = useRouter();
  const { user } = useCurrentUser();
  const { addPhotos } = useMealPhotos(user?.id);
  const { addActivity } = usePhysicalActivities(user?.id);

  const [photos, setPhotos] = useState<MealPhotoWithDescription[]>([]);
  const [uploading, setUploading] = useState(false);
  const [voiceResult, setVoiceResult] = useState<{
    transcription: string;
    synthesized: string;
    questions?: string[];
  } | null>(null);
  
  // Date for photos (default: today, max: 1 week ago)
  // Use UTC to ensure consistent date regardless of timezone
  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const today = format(todayUTC, "yyyy-MM-dd");
  const oneWeekAgoUTC = new Date(todayUTC);
  oneWeekAgoUTC.setUTCDate(oneWeekAgoUTC.getUTCDate() - 7);
  const oneWeekAgo = format(oneWeekAgoUTC, "yyyy-MM-dd");
  const [photoDate, setPhotoDate] = useState(today);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue,
  } = useForm<{ description: string; activityDate: string }>({
    defaultValues: {
      activityDate: today,
    },
  });

  const activityDate = watch("activityDate");
  const description = watch("description");

  const handleVoiceComplete = (
    transcription: string,
    synthesized: string,
    questions?: string[]
  ) => {
    setVoiceResult({ transcription, synthesized, questions });
  };

  const handleVoiceAccept = (description: string) => {
    setValue("description", description);
    setVoiceResult(null);
  };

  const handleVoiceEdit = (description: string) => {
    setValue("description", description);
  };

  const handleVoiceReject = () => {
    setVoiceResult(null);
  };

  const handlePhotoUpload = async () => {
    if (photos.length === 0) return;

    setUploading(true);
    try {
      const files = photos.map((p) => p.file);
      const descriptions = photos.map((p) => p.description || undefined);
      await addPhotos(files, photoDate, descriptions);
      setPhotos([]);
      setPhotoDate(today);
      toast.success(`${photos.length} foto${photos.length > 1 ? "s" : ""} subida${photos.length > 1 ? "s" : ""} correctamente`);
    } catch (error) {
      toast.error("Error al subir las fotos");
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (data: { description: string; activityDate: string }) => {
    if (!user?.id) {
      toast.error("Error: Usuario no encontrado");
      return;
    }

    if (!data.description.trim()) {
      toast.error("Por favor describe tu actividad física");
      return;
    }

    try {
      const newActivity = await addActivity(
        data.description,
        data.activityDate
      );

      if (newActivity) {
        const aiEstimated = (newActivity as any).aiEstimated;
        const questions = (newActivity as any).questions;
        
        if (aiEstimated) {
          toast.success(
            `Actividad guardada. Calorías estimadas por IA: ${newActivity.estimatedCalories} kcal`,
            {
              description: questions && questions.length > 0 
                ? `La IA tiene algunas preguntas: ${questions.join(", ")}`
                : undefined,
            }
          );
        } else {
          toast.success(
            `Actividad guardada. Calorías estimadas: ${newActivity.estimatedCalories} kcal`
          );
        }
        reset({ description: "", activityDate: today });
      }
    } catch (error) {
      toast.error("Error al guardar la actividad");
    }
  };

  return (
    <DashboardLayout>
      <DashboardHeader
        title="Registrar alimentación"
        subtitle="Sube fotos de tus comidas y registra tu actividad física"
      />

      <div className="space-y-8">
        {/* Photo Upload Section */}
        <Card>
          <CardHeader>
            <CardTitle>Fotos de comidas</CardTitle>
            <p className="text-sm text-neutral-500">
              Sube fotos de tus comidas del día
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormInput
              label="Fecha"
              type="date"
              value={photoDate}
              onChange={(e) => setPhotoDate(e.target.value)}
              max={today}
              min={oneWeekAgo}
              helperText="Puedes registrar fotos de hasta 1 semana atrás"
            />
            <MealPhotoUpload
              photos={photos}
              onPhotosChange={setPhotos}
              accept="image/*"
              maxSize={5}
              helperText="Puedes subir varias fotos del mismo día. Agrega una descripción opcional para cada foto."
            />
            {photos.length > 0 && (
              <div className="mt-4">
                <Button
                  onClick={handlePhotoUpload}
                  disabled={uploading}
                  className="w-full"
                >
                  {uploading ? "Subiendo..." : `Subir ${photos.length} foto${photos.length > 1 ? "s" : ""}`}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Physical Activity Section */}
        <Card>
          <CardHeader>
            <CardTitle>Actividad física del día</CardTitle>
            <p className="text-sm text-neutral-500">
              Describe tu actividad física para estimar calorías gastadas
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <FormInput
                label="Fecha"
                type="date"
                max={today}
                min={oneWeekAgo}
                {...register("activityDate")}
                error={errors.activityDate?.message}
                helperText="Puedes registrar actividades de hasta 1 semana atrás"
              />
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-neutral-900">
                    Descripción de actividad física
                  </label>
                  <VoiceRecorder
                    context="activity"
                    onTranscriptionComplete={handleVoiceComplete}
                    onError={(error) => {
                      toast.error(error);
                    }}
                  />
                </div>
                <FormTextarea
                  placeholder="Ej: Caminé 30 minutos por el parque, luego fui al gimnasio y hice pesas durante 45 minutos"
                  rows={4}
                  {...register("description")}
                  error={errors.description?.message}
                  helperText="El sistema estimará automáticamente las calorías gastadas usando IA basándose en tu descripción. No necesitas ingresar las calorías manualmente."
                />
                
                {/* Voice Result */}
                {voiceResult && (
                  <VoiceResult
                    transcription={voiceResult.transcription}
                    synthesized={voiceResult.synthesized}
                    questions={voiceResult.questions}
                    onAccept={handleVoiceAccept}
                    onEdit={handleVoiceEdit}
                    onReject={handleVoiceReject}
                    context="activity"
                  />
                )}
              </div>

              <div className="flex justify-end">
                <Button type="submit">Guardar actividad</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}

