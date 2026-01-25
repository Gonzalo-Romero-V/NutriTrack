"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { NutritionistHeader } from "@/components/layout/NutritionistHeader";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { WeightChart } from "@/components/dashboard/WeightChart";
import { CalorieBalanceChart } from "@/components/dashboard/CalorieBalanceChart";
import { RecommendationCard } from "@/components/dashboard/RecommendationCard";
import { PatientCard } from "@/components/dashboard/PatientCard";
import { Button } from "@/components/ui/button";
import {
  UtensilsCrossed,
  Flame,
  TrendingUp,
  Activity,
} from "lucide-react";
import { useCurrentUser } from "@/hooks/use-mock-data";
import {
  useWeightRecords,
  useCalorieEntries,
  useMealPhotos,
  usePhysicalActivities,
  useRecommendations,
  usePatientsForNutritionist,
} from "@/hooks/use-mock-data";
import {
  calculateBMI,
  calculateCaloricBalance,
  getBMIStatus,
  getLatestWeightAndHeight,
} from "@/lib/calculations";
import { format } from "date-fns";

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: userLoading } = useCurrentUser();
  // Only call usePatientsForNutritionist if user is a nutritionist
  const { patients } = usePatientsForNutritionist(
    user?.role === "NUTRITIONIST" ? user?.id : undefined
  );
  
  // Call all hooks before any conditional returns
  const patientId = user?.id;
  const { records: weightRecords } = useWeightRecords(patientId);
  const { entries: calorieEntries } = useCalorieEntries(patientId);
  const { photos: mealPhotos } = useMealPhotos(patientId);
  const { activities } = usePhysicalActivities(patientId);
  const { recommendations, markAsRead } = useRecommendations(patientId, "ALL");
  
  // Use useState to avoid hydration mismatch - only calculate on client
  const [today, setToday] = useState<string>("");
  
  useEffect(() => {
    if (!userLoading && !user) {
      router.push("/auth/signin");
      return;
    }
    // Set today only on client side to avoid hydration mismatch
    // Use UTC to ensure consistent date regardless of timezone
    const now = new Date();
    const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    setToday(format(todayUTC, "yyyy-MM-dd"));
  }, [user, userLoading, router]);
  
  // Log calories calculation only on client side after hydration
  // Must be before conditional returns to follow Rules of Hooks
  useEffect(() => {
    if (!today || !user || user.role !== "PATIENT" || !user.patientData) return;
    const todayEntries = calorieEntries.filter((e) => e.date.startsWith(today));
    const todayCaloriesConsumed = todayEntries.reduce((sum, entry) => sum + entry.calories, 0);
    const todayActivities = activities.filter((a) => a.date.startsWith(today));
    const caloriesBurned = todayActivities.reduce((sum, a) => sum + a.estimatedCalories, 0);
    const caloricBalance = calculateCaloricBalance(todayCaloriesConsumed, caloriesBurned);
  }, [today, activities, calorieEntries, user]);

  // Show nutritionist view
  if (user?.role === "NUTRITIONIST") {
    return (
      <div className="flex min-h-screen flex-col">
        <NutritionistHeader code={user.nutritionistCode || "NTR-XXXXXX"} />
        <main className="flex-1 overflow-y-auto bg-white p-8">
          <DashboardHeader
            title="Mis pacientes"
            subtitle="Pacientes vinculados a tu código"
          />

          {patients.length > 0 ? (
            <>
              <div className="mb-4">
                <span className="inline-flex items-center rounded-full bg-neutral-100 px-3 py-1 text-sm font-medium text-neutral-800">
                  {patients.length} {patients.length === 1 ? 'paciente' : 'pacientes'}
                </span>
              </div>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {patients.map((patient) => {
                  if (!patient.patientData) return null;
                  return (
                    <PatientCard
                      key={patient.id}
                      patientId={patient.id}
                      patientName={patient.patientData.name}
                      age={patient.patientData.age}
                      gender={patient.patientData.gender}
                      height={patient.patientData.height}
                      initialWeight={patient.patientData.initialWeight}
                    />
                  );
                })}
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-12 text-center">
              <p className="text-neutral-600">
                Aún no tienes pacientes vinculados. Comparte tu código único
                para que los pacientes se registren contigo.
              </p>
            </div>
          )}
        </main>
      </div>
    );
  }

  if (userLoading || !user || user.role !== "PATIENT") {
    return <div>Cargando...</div>;
  }

  const patientData = user.patientData;
  if (!patientData) {
    return <div>Error: Datos del paciente no encontrados</div>;
  }

  // Calculate today's metrics - use today from state to avoid hydration mismatch
  // Use only CalorieEntry (includes calories from meal photos)
  const todayEntries = today ? calorieEntries.filter((e) => e.date.startsWith(today)) : [];
  const todayCaloriesConsumed = todayEntries.reduce((sum, entry) => sum + entry.calories, 0);
  const todayActivities = today ? activities.filter((a) => a.date.startsWith(today)) : [];
  const caloriesBurned = todayActivities.reduce((sum, a) => sum + a.estimatedCalories, 0);
  const caloricBalance = calculateCaloricBalance(
    todayCaloriesConsumed,
    caloriesBurned
  );

  // Get latest weight and height using centralized function
  const { weight: latestWeight, height: latestHeight } = getLatestWeightAndHeight(
    weightRecords,
    patientData.height,
    patientData.initialWeight
  );
  const bmi = calculateBMI(latestWeight, latestHeight);
  const bmiStatus = getBMIStatus(bmi);

  // Prepare chart data (sort records by date ASC for consistency)
  const sortedWeightRecords = [...weightRecords].sort((a, b) => 
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  const weightChartData = sortedWeightRecords.map((r) => ({
    date: r.date,
    weight: r.weight,
    height: r.height, // Agregar altura si está disponible
  }));

  // Last 7 days calorie balance - using only CalorieEntry
  // Only calculate if today is set (client-side) to avoid hydration mismatch
  const calorieBalanceData = [];
  if (today) {
    // Use UTC to ensure consistent date calculation regardless of timezone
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

  // Recent recommendations (last 3)
  const recentRecommendations = recommendations.slice(0, 3);

  return (
    <DashboardLayout>
      <DashboardHeader
        title="Dashboard"
        subtitle="Resumen de tu seguimiento nutricional"
      />

      {/* Metrics Cards */}
      <div className="mb-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Calorías ingeridas"
          value={todayCaloriesConsumed}
          unit="kcal"
          icon={UtensilsCrossed}
          iconColor="primary"
          subtitle="Hoy"
        />
        <MetricCard
          title="Calorías gastadas"
          value={caloriesBurned}
          unit="kcal"
          icon={Flame}
          iconColor="warning"
          subtitle="Estimado"
        />
        <MetricCard
          title="Balance calórico"
          value={caloricBalance > 0 ? `+${caloricBalance}` : caloricBalance}
          unit="kcal"
          icon={caloricBalance >= 0 ? TrendingUp : TrendingUp}
          iconColor={caloricBalance >= 0 ? "success" : "error"}
          subtitle="Balance del día"
        />
        <MetricCard
          title="IMC actual"
          value={bmi.toFixed(1)}
          unit="kg/m²"
          icon={Activity}
          iconColor="info"
          badge={{
            label: bmiStatus.label,
            variant: bmiStatus.color,
          }}
        />
      </div>

      {/* Charts */}
      <div className="mb-8 grid gap-6 md:grid-cols-2">
        <WeightChart data={weightChartData} />
        <CalorieBalanceChart data={calorieBalanceData} />
      </div>

      {/* Recent Recommendations */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-neutral-900">
            Recomendaciones recientes
          </h2>
          <Link href="/dashboard/recomendaciones">
            <Button variant="link">Ver todas</Button>
          </Link>
        </div>

        {recentRecommendations.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {recentRecommendations.map((rec) => (
              <RecommendationCard
                key={rec.id}
                {...rec}
                compact
                onMarkAsRead={markAsRead}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-8 text-center">
            <p className="text-neutral-600">
              Aún no tienes recomendaciones. Tu nutricionista te enviará
              recomendaciones personalizadas.
            </p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

