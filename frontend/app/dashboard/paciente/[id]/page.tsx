"use client";

import { use, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { format, subDays, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { NutritionistHeader } from "@/components/layout/NutritionistHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WeightChart } from "@/components/dashboard/WeightChart";
import { CalorieBalanceChart } from "@/components/dashboard/CalorieBalanceChart";
import { RecommendationCard } from "@/components/dashboard/RecommendationCard";
import { FormInput } from "@/components/forms/FormInput";
import { FormTextarea } from "@/components/forms/FormTextarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCurrentUser } from "@/hooks/use-mock-data";
import {
  useWeightRecords,
  useCalorieEntries,
  useMealPhotos,
  usePhysicalActivities,
  useRecommendations,
} from "@/hooks/use-mock-data";
import { mockDataAPI, type User } from "@/lib/mock-data";
import {
  calculateBMI,
  calculateCaloricBalance,
  getBMIStatus,
  formatRelativeTime,
  getLatestWeightAndHeight,
} from "@/lib/calculations";
import { toast } from "sonner";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function PatientDetailPage({ params }: PageProps) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useCurrentUser();
  const [patient, setPatient] = useState<User | undefined>(undefined);
  const [patientLoading, setPatientLoading] = useState(true);

  useEffect(() => {
    const loadPatient = async () => {
      try {
        const loadedPatient = await mockDataAPI.getUserById(id);
        setPatient(loadedPatient);
      } catch (error) {
        setPatient(undefined);
      } finally {
        setPatientLoading(false);
      }
    };
    loadPatient();
  }, [id]);

  const { records: weightRecords } = useWeightRecords(id);
  const { entries: calorieEntries } = useCalorieEntries(id);
  const { photos: mealPhotos, updatePhotoCalories } = useMealPhotos(id);
  const { activities, updateActivityCalories } = usePhysicalActivities(id);
  const { recommendations, addRecommendation } = useRecommendations(id);

  // Use useState to avoid hydration mismatch - initialize empty, set in useEffect
  const [todayStr, setTodayStr] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedActivityDate, setSelectedActivityDate] = useState<string>("");
  
  // Set today only on client side to avoid hydration mismatch
  // Use UTC to ensure consistent date regardless of timezone
  useEffect(() => {
    const now = new Date();
    const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const today = format(todayUTC, "yyyy-MM-dd");
    setTodayStr(today);
    setSelectedDate(today);
    setSelectedActivityDate(today);
  }, []);
  const [photoCalorieInputs, setPhotoCalorieInputs] = useState<Record<string, string>>({});
  const [activityCalorieInputs, setActivityCalorieInputs] = useState<Record<string, string>>({});
  const [savingPhotoId, setSavingPhotoId] = useState<string | null>(null);
  const [savingActivityId, setSavingActivityId] = useState<string | null>(null);
  const recommendationForm = useForm<{ title: string; content: string }>();

  // Initialize photo calorie inputs with existing values when photos load or date changes
  useEffect(() => {
    if (mealPhotos.length === 0) {
      setPhotoCalorieInputs({});
      return;
    }

    // Group photos by date to get photos for selected date
    const photosByDateTemp: Record<string, typeof mealPhotos> = {};
    mealPhotos.forEach((photo) => {
      const date = photo.date.split("T")[0];
      if (!photosByDateTemp[date]) {
        photosByDateTemp[date] = [];
      }
      photosByDateTemp[date].push(photo);
    });

    // Get photos for selected date
    const photosForSelectedDate = selectedDate ? (photosByDateTemp[selectedDate] || []) : [];

    // Initialize inputs with existing calorie values for photos in selected date
    const initialInputs: Record<string, string> = {};
    photosForSelectedDate.forEach((photo) => {
      if (photo.calories !== undefined && photo.calories !== null) {
        initialInputs[photo.id] = photo.calories.toString();
      }
    });

    // Update inputs, preserving any user edits that aren't for the selected date
    setPhotoCalorieInputs((prev) => {
      // Keep inputs for photos not in selected date (preserve edits)
      const preservedInputs: Record<string, string> = {};
      mealPhotos.forEach((photo) => {
        const photoDate = photo.date.split("T")[0];
        if (photoDate !== selectedDate && prev[photo.id]) {
          preservedInputs[photo.id] = prev[photo.id];
        }
      });
      // Merge with new inputs for selected date
      return { ...preservedInputs, ...initialInputs };
    });
  }, [mealPhotos, selectedDate]);

  // Initialize activity calorie inputs with existing values when activities load
  useEffect(() => {
    if (activities.length === 0) return;

    const initialInputs: Record<string, string> = {};
    activities.forEach((activity) => {
      if (activity.estimatedCalories !== undefined && activity.estimatedCalories !== null) {
        initialInputs[activity.id] = activity.estimatedCalories.toString();
      }
    });
    setActivityCalorieInputs((prev) => {
      // Merge with existing inputs to preserve user edits
      return { ...initialInputs, ...prev };
    });
  }, [activities]);

  // Update selectedDate when photos change - set to first available date if current has no photos
  useEffect(() => {
    if (mealPhotos.length === 0) return;

    const photosByDateTemp: Record<string, typeof mealPhotos> = {};
    mealPhotos.forEach((photo) => {
      const date = photo.date.split("T")[0];
      if (!photosByDateTemp[date]) {
        photosByDateTemp[date] = [];
      }
      photosByDateTemp[date].push(photo);
    });
    const availableDatesTemp = Object.keys(photosByDateTemp).sort((a, b) => b.localeCompare(a));
    
    // If no date selected or selected date has no photos, set to first available (prefer today)
    if (availableDatesTemp.length > 0) {
      const currentSelectedDate = selectedDate;
      if (!currentSelectedDate || !photosByDateTemp[currentSelectedDate]) {
        const newDate = availableDatesTemp.includes(todayStr) ? todayStr : availableDatesTemp[0];
        setSelectedDate(newDate);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mealPhotos, todayStr]);

  // Update selectedActivityDate when activities change - set to first available date if current has no activities
  useEffect(() => {
    if (activities.length === 0) return;

    const activitiesByDateTemp: Record<string, typeof activities> = {};
    activities.forEach((activity) => {
      const date = activity.date.split("T")[0];
      if (!activitiesByDateTemp[date]) {
        activitiesByDateTemp[date] = [];
      }
      activitiesByDateTemp[date].push(activity);
    });
    const availableActivityDatesTemp = Object.keys(activitiesByDateTemp).sort((a, b) => b.localeCompare(a));
    
    // If no date selected or selected date has no activities, set to first available (prefer today)
    if (availableActivityDatesTemp.length > 0) {
      const currentSelectedActivityDate = selectedActivityDate;
      if (!currentSelectedActivityDate || !activitiesByDateTemp[currentSelectedActivityDate]) {
        const newDate = availableActivityDatesTemp.includes(todayStr) ? todayStr : availableActivityDatesTemp[0];
        setSelectedActivityDate(newDate);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activities, todayStr]);

  // Redirect if user is not a nutritionist
  useEffect(() => {
    if (user && user.role !== "NUTRITIONIST") {
      router.push("/dashboard");
    }
  }, [user, router]);
  
  // Log calories calculation only on client side after hydration
  // Must be before any conditional returns to follow Rules of Hooks
  useEffect(() => {
    if (!todayStr) return;
    const todayEntries = calorieEntries.filter((e) => e.date.startsWith(todayStr));
    const todayCaloriesConsumed = todayEntries.reduce((sum, entry) => sum + entry.calories, 0);
    const todayActivities = activities.filter((a) => a.date.startsWith(todayStr));
    const todayCaloriesBurned = todayActivities.reduce((sum, a) => sum + a.estimatedCalories, 0);
    const calorieBalance = calculateCaloricBalance(todayCaloriesConsumed, todayCaloriesBurned);
  }, [todayStr, activities, calorieEntries, id]);

  if (!user || user.role !== "NUTRITIONIST") {
    return null;
  }

  if (!patient || !patient.patientData) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <NutritionistHeader code={user.nutritionistCode || "NTR-XXXXXX"} />
        <main className="flex-1 bg-white p-8">
          <p>Paciente no encontrado</p>
        </main>
      </div>
    );
  }

  const patientData = patient.patientData;
  // Get latest weight and height using centralized function
  const { weight: latestWeight, height: latestHeight } = getLatestWeightAndHeight(
    weightRecords,
    patientData.height,
    patientData.initialWeight
  );
  const bmi = calculateBMI(latestWeight, latestHeight);
  const bmiStatus = getBMIStatus(bmi);

  // Sort weight records by date ASC for chart data consistency
  const sortedWeightRecords = [...weightRecords].sort((a, b) => 
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  // Calculate calories for today - use only CalorieEntry (includes calories from meal photos)
  const todayEntries = todayStr ? calorieEntries.filter((e) => e.date.startsWith(todayStr)) : [];
  const todayCaloriesConsumed = todayEntries.reduce((sum, entry) => sum + entry.calories, 0);
  // Calculate calories burned from activities for today
  const todayActivities = todayStr ? activities.filter((a) => a.date.startsWith(todayStr)) : [];
  const todayCaloriesBurned = todayActivities.reduce((sum, a) => sum + a.estimatedCalories, 0);
  const calorieBalance = calculateCaloricBalance(todayCaloriesConsumed, todayCaloriesBurned);

  // Group photos by date
  const photosByDate: Record<string, typeof mealPhotos> = {};
  mealPhotos.forEach((photo) => {
    const date = photo.date.split("T")[0];
    if (!photosByDate[date]) {
      photosByDate[date] = [];
    }
    photosByDate[date].push(photo);
  });

  // Get available dates (dates that have photos)
  const availableDates = Object.keys(photosByDate).sort((a, b) => b.localeCompare(a));

  // Filter photos by selected date
  const filteredPhotos = selectedDate ? (photosByDate[selectedDate] || []) : [];

  // Calculate total calories for selected date
  // Calculate total calories for selected date using CalorieEntry
  const totalCaloriesForDate = calorieEntries
    .filter((e) => e.date.startsWith(selectedDate))
    .reduce((sum, entry) => sum + entry.calories, 0);

  const handleSavePhotoCalories = async (photoId: string) => {
    const inputValue = photoCalorieInputs[photoId];
    const calories = inputValue ? parseInt(inputValue) : 0;
    
    if (!inputValue || calories <= 0) {
      toast.error("Ingresa un valor válido de calorías");
      return;
    }

    setSavingPhotoId(photoId);
    try {
      await updatePhotoCalories(photoId, calories);
      toast.success("Calorías guardadas correctamente");
      // The hook will reload photos and update the state
      // The useEffect will sync photoCalorieInputs with the updated photo.calories values
    } catch (error) {
      toast.error("Error al guardar calorías");
    } finally {
      setSavingPhotoId(null);
    }
  };

  // Group activities by date
  const activitiesByDate: Record<string, typeof activities> = {};
  activities.forEach((activity) => {
    const date = activity.date.split("T")[0];
    if (!activitiesByDate[date]) {
      activitiesByDate[date] = [];
    }
    activitiesByDate[date].push(activity);
  });

  // Get available activity dates
  const availableActivityDates = Object.keys(activitiesByDate).sort((a, b) => b.localeCompare(a));

  const handleSaveActivityCalories = async (activityId: string) => {
    const calories = parseInt(activityCalorieInputs[activityId] || "0");
    if (calories <= 0) {
      toast.error("Ingresa un valor válido de calorías");
      return;
    }

    setSavingActivityId(activityId);
    try {
      await updateActivityCalories(activityId, calories);
      toast.success("Calorías actualizadas correctamente");
      setActivityCalorieInputs({ ...activityCalorieInputs, [activityId]: "" });
    } catch (error) {
      toast.error("Error al actualizar calorías");
    } finally {
      setSavingActivityId(null);
    }
  };

  const handleAddRecommendation = async (data: {
    title: string;
    content: string;
  }) => {
    try {
      // Use UTC to ensure consistent date
      const now = new Date();
      const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
      await addRecommendation({
        patientId: id,
        date: todayUTC.toISOString(),
        title: data.title,
        content: data.content,
        type: "NUTRITIONIST",
      });

      toast.success("Recomendación guardada");
      recommendationForm.reset();
    } catch (error) {
      toast.error("Error al guardar recomendación");
    }
  };

  // Prepare chart data (use sorted records for consistency)
  const weightChartData = sortedWeightRecords.map((r) => ({
    date: r.date,
    weight: r.weight,
    height: r.height, // Agregar altura si está disponible
  }));

  // Only calculate if todayStr is set (client-side) to avoid hydration mismatch
  const calorieBalanceData = [];
  if (todayStr) {
    // Use UTC to ensure consistent date calculation regardless of timezone
    // UNIFIED: Show 7 days to match patient dashboard (semanal = weekly)
    const now = new Date();
    const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    for (let i = 6; i >= 0; i--) {
      const date = new Date(todayUTC);
      date.setUTCDate(date.getUTCDate() - i);
      const dateStr = format(date, "yyyy-MM-dd");
      const dayEntries = calorieEntries.filter((e) => e.date.startsWith(dateStr));
      const dayActivities = activities.filter((a) => a.date.startsWith(dateStr));
      const consumed = dayEntries.reduce((sum, entry) => sum + entry.calories, 0);
      const burned = dayActivities.reduce((sum, a) => sum + (a.estimatedCalories || 0), 0);
      calorieBalanceData.push({
        date: dateStr,
        balance: consumed - burned,
      });
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <NutritionistHeader code={user.nutritionistCode || "NTR-XXXXXX"} />
      <main className="flex-1 overflow-y-auto bg-white p-8">
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => router.push("/dashboard")}
            className="mb-4"
          >
            ← Volver a pacientes
          </Button>
          <h1 className="text-2xl font-bold text-neutral-900">
            {patientData.name}
          </h1>
        </div>

        <Tabs defaultValue="resumen" className="space-y-6">
          <TabsList>
            <TabsTrigger value="resumen">Resumen</TabsTrigger>
            <TabsTrigger value="fotos">Fotos de comidas</TabsTrigger>
            <TabsTrigger value="actividad">Actividad física</TabsTrigger>
            <TabsTrigger value="recomendaciones">Recomendaciones</TabsTrigger>
          </TabsList>

          <TabsContent value="resumen" className="space-y-6">
            {/* Personal Data */}
            <Card>
              <CardHeader>
                <CardTitle>Datos personales</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3">
                <div>
                  <p className="text-sm text-neutral-600">Nombre</p>
                  <p className="font-medium text-neutral-900">{patientData.name}</p>
                </div>
                <div>
                  <p className="text-sm text-neutral-600">Edad</p>
                  <p className="font-medium text-neutral-900">{patientData.age} años</p>
                </div>
                <div>
                  <p className="text-sm text-neutral-600">Sexo</p>
                  <p className="font-medium text-neutral-900">
                    {patientData.gender === "MALE"
                      ? "Masculino"
                      : patientData.gender === "FEMALE"
                      ? "Femenino"
                      : "Otro"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-neutral-600">Talla inicial</p>
                  <p className="font-medium text-neutral-900">{patientData.height} cm</p>
                </div>
                <div>
                  <p className="text-sm text-neutral-600">Peso inicial</p>
                  <p className="font-medium text-neutral-900">{patientData.initialWeight} kg</p>
                </div>
              </CardContent>
            </Card>

            {/* Current Metrics */}
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardContent className="p-6">
                  <p className="text-sm text-neutral-600">IMC actual</p>
                  <div className="mt-2 flex items-baseline gap-2">
                    <p className="text-2xl font-bold text-neutral-900">{bmi.toFixed(1)}</p>
                    <Badge variant={bmiStatus.color}>{bmiStatus.label}</Badge>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <p className="text-sm text-neutral-600">Peso actual</p>
                  <p className="mt-2 text-2xl font-bold text-neutral-900">
                    {latestWeight.toFixed(1)} kg
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <p className="text-sm text-neutral-600">Balance calórico hoy</p>
                  <p className="mt-2 text-2xl font-bold text-neutral-900">
                    {calorieBalance > 0 ? "+" : ""}
                    {calorieBalance} kcal
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Charts */}
            <div className="grid gap-6 md:grid-cols-2">
              <WeightChart data={weightChartData} />
              <CalorieBalanceChart data={calorieBalanceData} />
            </div>
          </TabsContent>

          <TabsContent value="fotos" className="space-y-6">
            {availableDates.length > 0 ? (
              <>
                {/* Date Filter */}
                <Card>
                  <CardHeader>
                    <CardTitle>Alimentación</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <FormInput
                      label="Fecha"
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      max={todayStr || (() => {
                        const now = new Date();
                        const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
                        return format(todayUTC, "yyyy-MM-dd");
                      })()}
                      min={availableDates.length > 0 ? availableDates[availableDates.length - 1] : undefined}
                      helperText="Selecciona una fecha para ver las comidas del día"
                    />
                  </CardContent>
                </Card>

                {/* Photos for selected date */}
                {filteredPhotos.length > 0 ? (
                  <div className="space-y-4">
                    {filteredPhotos.map((photo) => {
                      const hasCalories = photo.calories !== undefined && photo.calories !== null;
                      const isEditing = hasCalories;
                      return (
                      <Card key={photo.id}>
                        {isEditing && (
                          <div className="border-b border-primary-200 bg-primary-50 px-6 py-3">
                            <div className="flex items-center gap-2">
                              <Badge variant="default" className="bg-primary-600">
                                Ya estimado
                              </Badge>
                              <p className="text-sm text-neutral-700">
                                Esta comida ya tiene calorías estimadas. Puedes actualizar el valor.
                              </p>
                            </div>
                          </div>
                        )}
                        <CardContent className="p-6">
                          <div className="grid gap-6 md:grid-cols-2">
                            {/* Photo */}
                            <div className="space-y-4">
                              <div className="aspect-square overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100">
                                {photo.url ? (
                                  <img
                                    src={
                                      photo.url.startsWith("http") 
                                        ? photo.url 
                                        : photo.url.startsWith("/")
                                        ? `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}${photo.url}`
                                        : `/${photo.url}`
                                    }
                                    alt={photo.filename || "Foto de comida"}
                                    className="h-full w-full object-cover"
                                    onError={(e) => {
                                      const target = e.currentTarget;
                                      target.style.display = "none";
                                      const parent = target.parentElement;
                                      if (parent && !parent.querySelector(".error-message")) {
                                        const errorDiv = document.createElement("div");
                                        errorDiv.className = "error-message flex h-full items-center justify-center text-neutral-400 p-4";
                                        errorDiv.innerHTML = `
                                          <div class="text-center">
                                            <p class="font-medium mb-1">Imagen no disponible</p>
                                            <p class="text-xs text-neutral-500">${photo.filename || photo.url}</p>
                                          </div>
                                        `;
                                        parent.appendChild(errorDiv);
                                      }
                                    }}
                                  />
                                ) : (
                                  <div className="flex h-full items-center justify-center text-neutral-400">
                                    <p>URL de imagen no disponible</p>
                                  </div>
                                )}
                              </div>
                              {photo.description && (
                                <div>
                                  <p className="text-sm font-medium text-neutral-600 mb-1">
                                    Descripción del paciente:
                                  </p>
                                  <p className="text-sm text-neutral-900 bg-neutral-50 p-3 rounded-lg">
                                    {photo.description}
                                  </p>
                                </div>
                              )}
                            </div>

                            {/* Calories Input */}
                            <div className="space-y-4">
                              <div>
                                <FormInput
                                  label="Calorías estimadas (kcal)"
                                  type="number"
                                  placeholder={hasCalories ? `Actual: ${photo.calories} kcal` : "Ej: 450"}
                                  value={
                                    photoCalorieInputs[photo.id] !== undefined && photoCalorieInputs[photo.id] !== ""
                                      ? photoCalorieInputs[photo.id]
                                      : hasCalories
                                      ? photo.calories!.toString()
                                      : ""
                                  }
                                  onChange={(e) =>
                                    setPhotoCalorieInputs({
                                      ...photoCalorieInputs,
                                      [photo.id]: e.target.value,
                                    })
                                  }
                                  helperText={
                                    hasCalories
                                      ? "Valor guardado. Modifica y guarda para actualizar."
                                      : "Ingresa las calorías estimadas para esta comida"
                                  }
                                />
                              </div>
                              {hasCalories && (
                                <div className="rounded-lg bg-primary-50 p-3 border border-primary-200">
                                  <p className="text-sm text-primary-600 font-medium">Calorías guardadas:</p>
                                  <p className="text-lg font-bold text-primary-900">{photo.calories} kcal</p>
                                </div>
                              )}
                              <Button
                                onClick={() => handleSavePhotoCalories(photo.id)}
                                disabled={
                                  savingPhotoId === photo.id ||
                                  (!photoCalorieInputs[photo.id] && !hasCalories) ||
                                  !!(photoCalorieInputs[photo.id] && parseInt(photoCalorieInputs[photo.id]) <= 0)
                                }
                                className="w-full"
                                variant={hasCalories ? "outline" : "default"}
                              >
                                {savingPhotoId === photo.id
                                  ? "Guardando..."
                                  : hasCalories
                                  ? "Actualizar calorías"
                                  : "Guardar calorías"}
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      );
                    })}

                    {/* Total Summary */}
                    {totalCaloriesForDate > 0 && (
                      <Card>
                        <CardContent className="p-6">
                          <div className="flex items-center justify-between">
                            <p className="text-lg font-semibold text-neutral-900">
                              Total de calorías del día:
                            </p>
                            <p className="text-2xl font-bold text-primary-600">
                              {totalCaloriesForDate} kcal
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                ) : availableDates.length > 0 ? (
                  <Card>
                    <CardContent className="p-12 text-center">
                      <p className="text-neutral-600 mb-2">
                        No hay fotos de comidas para la fecha seleccionada ({format(parseISO(selectedDate + "T12:00:00"), "d 'de' MMMM, yyyy", { locale: es })}).
                      </p>
                      <p className="text-sm text-neutral-500">
                        Fechas disponibles con fotos: {availableDates.map(d => format(parseISO(d + "T12:00:00"), "d/M/yyyy", { locale: es })).join(", ")}
                      </p>
                    </CardContent>
                  </Card>
                ) : null}
              </>
            ) : (
              <Card>
                <CardContent className="p-12 text-center">
                  <p className="text-neutral-600">
                    El paciente aún no ha subido fotos de comidas.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="actividad" className="space-y-6">
            {availableActivityDates.length > 0 ? (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle>Actividad Física</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <FormInput
                      label="Fecha"
                      type="date"
                      value={selectedActivityDate}
                      onChange={(e) => setSelectedActivityDate(e.target.value)}
                      max={todayStr || (() => {
                        const now = new Date();
                        const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
                        return format(todayUTC, "yyyy-MM-dd");
                      })()}
                      min={availableActivityDates.length > 0 ? availableActivityDates[availableActivityDates.length - 1] : undefined}
                      helperText="Selecciona una fecha para ver las actividades del día"
                    />
                  </CardContent>
                </Card>

                {/* Activities for selected date */}
                {selectedActivityDate && activitiesByDate[selectedActivityDate] && activitiesByDate[selectedActivityDate].length > 0 ? (
                  <Card>
                    <CardHeader>
                      <CardTitle>
                        {format(parseISO(selectedActivityDate + "T12:00:00"), "d 'de' MMMM, yyyy", {
                          locale: es,
                        })}
                      </CardTitle>
                      <p className="mt-1 text-sm text-neutral-600">
                        {activitiesByDate[selectedActivityDate].length} actividad{activitiesByDate[selectedActivityDate].length > 1 ? "es" : ""}
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {activitiesByDate[selectedActivityDate].map((activity) => (
                          <div
                            key={activity.id}
                            className="rounded-lg border border-neutral-200 p-4 space-y-3"
                          >
                            <div>
                              <p className="text-sm font-medium text-neutral-600 mb-1">
                                Descripción:
                              </p>
                              <p className="text-sm text-neutral-900 bg-neutral-50 p-3 rounded-lg">
                                {activity.description}
                              </p>
                            </div>
                            <div className="grid gap-4 md:grid-cols-2">
                              <div>
                                <FormInput
                                  label="Calorías estimadas (kcal)"
                                  type="number"
                                  placeholder="Ej: 300"
                                  value={
                                    activityCalorieInputs[activity.id] !== undefined
                                      ? activityCalorieInputs[activity.id]
                                      : activity.estimatedCalories.toString()
                                  }
                                  onChange={(e) =>
                                    setActivityCalorieInputs({
                                      ...activityCalorieInputs,
                                      [activity.id]: e.target.value,
                                    })
                                  }
                                  helperText="Corrige las calorías estimadas si es necesario"
                                />
                              </div>
                              <div className="flex items-end">
                                <Button
                                  onClick={() => handleSaveActivityCalories(activity.id)}
                                  disabled={
                                    savingActivityId === activity.id ||
                                    (!activityCalorieInputs[activity.id] &&
                                      activity.estimatedCalories === 0)
                                  }
                                  className="w-full"
                                >
                                  {savingActivityId === activity.id
                                    ? "Guardando..."
                                    : "Guardar corrección"}
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                ) : selectedActivityDate && availableActivityDates.length > 0 ? (
                  <Card>
                    <CardContent className="p-12 text-center">
                      <p className="text-neutral-600 mb-2">
                        No hay actividades físicas para la fecha seleccionada ({format(parseISO(selectedActivityDate + "T12:00:00"), "d 'de' MMMM, yyyy", { locale: es })}).
                      </p>
                      <p className="text-sm text-neutral-500">
                        Fechas disponibles con actividades: {availableActivityDates.map(d => format(parseISO(d + "T12:00:00"), "d/M/yyyy", { locale: es })).join(", ")}
                      </p>
                    </CardContent>
                  </Card>
                ) : null}
              </>
            ) : (
              <Card>
                <CardContent className="p-12 text-center">
                  <p className="text-neutral-600">
                    El paciente aún no ha registrado actividades físicas.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="recomendaciones" className="space-y-6">
            {/* Existing Recommendations */}
            {recommendations.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">
                  Recomendaciones existentes
                </h3>
                {recommendations.map((rec) => (
                  <RecommendationCard key={rec.id} {...rec} />
                ))}
              </div>
            )}

            {/* New Recommendation Form */}
            <Card>
              <CardHeader>
                <CardTitle>Escribir nueva recomendación</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={recommendationForm.handleSubmit(
                    handleAddRecommendation
                  )}
                  className="space-y-4"
                >
                  <FormInput
                    label="Título"
                    placeholder="Ej: Ajuste en consumo de proteínas"
                    {...recommendationForm.register("title")}
                    error={recommendationForm.formState.errors.title?.message}
                  />

                  <FormTextarea
                    label="Contenido"
                    placeholder="Escribe tu recomendación personalizada para el paciente..."
                    rows={6}
                    {...recommendationForm.register("content")}
                    error={
                      recommendationForm.formState.errors.content?.message
                    }
                  />

                  <Button type="submit">Guardar recomendación</Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
