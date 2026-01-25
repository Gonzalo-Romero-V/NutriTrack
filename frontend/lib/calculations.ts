/**
 * Utility functions for nutritional calculations
 */

import type { WeightRecord } from "./mock-data";

/**
 * Get the most recent weight and height for BMI calculation
 * @param weightRecords Array of weight records (should be sorted by date ASC)
 * @param patientHeight Default height from patient data
 * @param initialWeight Default weight from patient data
 * @returns Object with latest weight and height to use for BMI
 */
export function getLatestWeightAndHeight(
  weightRecords: WeightRecord[],
  patientHeight: number,
  initialWeight: number
): { weight: number; height: number } {
  // Handle edge cases
  if (weightRecords.length === 0) {
    return { 
      weight: initialWeight > 0 ? initialWeight : 0, 
      height: patientHeight > 0 ? patientHeight : 0 
    };
  }
  
  // Sort records: first by date DESC (most recent date first), then by createdAt DESC (most recent creation first)
  // This ensures we get the most recent record by date, and if multiple exist on same date, the most recently created one
  const sortedRecords = [...weightRecords].sort((a, b) => {
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();
    if (dateA !== dateB) {
      return dateB - dateA; // DESC: most recent date first
    }
    // If same date, sort by createdAt DESC (most recent creation first)
    const createdAtA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const createdAtB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return createdAtB - createdAtA; // DESC: most recent creation first
  });
  
  // Get the first record after sorting (most recent date, and if same date, most recent creation)
  const latestRecord = sortedRecords[0];
  
  // Detect potential swaps only when the ordering is implausible
  // (peso >= talla, proporción muy alta, o talla ausente)
  const weightLooksLikeHeight = latestRecord.weight >= 50 && latestRecord.weight <= 250;
  const heightLooksLikeWeight =
    latestRecord.height !== undefined &&
    latestRecord.height >= 20 &&
    latestRecord.height <= 300;
  const swapCandidate = weightLooksLikeHeight && heightLooksLikeWeight;
  const orderedSuggestsSwap =
    latestRecord.height !== undefined && latestRecord.weight >= latestRecord.height;
  const extremeRatio =
    latestRecord.height !== undefined &&
    latestRecord.height > 0 &&
    latestRecord.weight / latestRecord.height > 2;
  const missingHeight = latestRecord.height === undefined || latestRecord.height === null;
  const shouldSwap = swapCandidate && (orderedSuggestsSwap || extremeRatio || missingHeight);
  
  let weight = shouldSwap
    ? (latestRecord.height ?? initialWeight)
    : (latestRecord.weight ?? initialWeight);
  let height = shouldSwap
    ? (latestRecord.weight ?? patientHeight)
    : (latestRecord.height ?? patientHeight);
  
  // Sanity check: if swapping yields an implausible BMI, keep original order
  if (shouldSwap) {
    const bmiSwapped = calculateBMI(
      weight ?? initialWeight,
      height ?? patientHeight
    );
    const bmiOriginal = calculateBMI(
      latestRecord.weight ?? initialWeight,
      (latestRecord.height ?? patientHeight)
    );
    const isPlausibleBMI = (value: number) => value >= 10 && value <= 90;
    if ((!isPlausibleBMI(bmiSwapped) || bmiSwapped === 0) && isPlausibleBMI(bmiOriginal)) {
      weight = latestRecord.weight ?? initialWeight;
      height = latestRecord.height ?? patientHeight;
    }
  }
  
  // Validate weight (should be 20-300 kg)
  if (weight <= 0 || weight < 20 || weight > 300) {
    weight = initialWeight;
  }
  
  // Validate height (should be 50-250 cm)
  if (!height || height <= 0 || height < 50 || height > 250) {
    height = patientHeight;
  }
  
  return { weight, height };
}

/**
 * Calculate BMI (Body Mass Index)
 * @param weight Weight in kg
 * @param height Height in cm
 * @returns BMI value rounded to 1 decimal
 */
export function calculateBMI(weight: number, height: number): number {
  if (height <= 0 || weight <= 0) return 0;
  const heightInMeters = height / 100;
  return Math.round((weight / (heightInMeters * heightInMeters)) * 10) / 10;
}

/**
 * Get BMI status label and color
 */
export function getBMIStatus(bmi: number): {
  label: string;
  color: "success" | "warning" | "destructive";
} {
  if (bmi < 18.5) {
    return { label: "Bajo peso", color: "warning" };
  } else if (bmi < 25) {
    return { label: "Normal", color: "success" };
  } else if (bmi < 30) {
    return { label: "Sobrepeso", color: "warning" };
  } else {
    return { label: "Obesidad", color: "destructive" };
  }
}

/**
 * Calculate caloric balance
 * @param consumed Calories consumed
 * @param burned Calories burned
 * @returns Balance (positive = surplus, negative = deficit)
 */
export function calculateCaloricBalance(
  consumed: number,
  burned: number
): number {
  return consumed - burned;
}

/**
 * Estimate calories burned from activity description (mock)
 * Uses simple keyword matching
 */
export function estimateCaloriesBurned(description: string): number {
  if (!description || description.trim().length === 0) return 0;

  const lowerDescription = description.toLowerCase();
  let totalCalories = 0;
  const { ACTIVITY_CALORIES, BASE_CALORIES_PER_HOUR } = require("./constants") as {
    ACTIVITY_CALORIES: Record<string, number>;
    BASE_CALORIES_PER_HOUR: number;
  };

  // Check for time mentions (minutes, horas, etc.)
  const timePattern = /(\d+)\s*(minutos?|mins?|horas?|hrs?|h)/gi;
  const timeMatches = Array.from(lowerDescription.matchAll(timePattern));

  // Check for activity keywords
  for (const [activity, calories] of Object.entries(ACTIVITY_CALORIES)) {
    if (lowerDescription.includes(activity)) {
      // If time is mentioned, use it; otherwise default to 30 minutes
      const timeMatch = timeMatches.find((m) =>
        lowerDescription.substring(
          lowerDescription.indexOf(activity),
          lowerDescription.indexOf(activity) + 100
        ).includes(m[0])
      );

      if (timeMatch) {
        const timeValue = parseInt(timeMatch[1]);
        const timeUnit = timeMatch[2].toLowerCase();
        const minutes =
          timeUnit.includes("hora") || timeUnit.includes("hr")
            ? timeValue * 60
            : timeValue;
        const caloriesNumber = Number(calories) || 0;
        totalCalories += Math.round((caloriesNumber * minutes) / 30);
      } else {
        // Default to 30 minutes
        totalCalories += Number(calories) || 0;
      }
    }
  }

  // If no specific activity found but description exists, estimate based on length
  if (totalCalories === 0 && description.length > 20) {
    totalCalories = BASE_CALORIES_PER_HOUR / 2; // 30 min default
  }

  return totalCalories;
}

/**
 * Format date to readable string
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("es-ES", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * Format date to relative time (e.g., "hace 2 días")
 */
export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  const diffInMs = now.getTime() - d.getTime();
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInDays === 0) return "Hoy";
  if (diffInDays === 1) return "Ayer";
  if (diffInDays < 7) return `Hace ${diffInDays} días`;
  if (diffInDays < 30) {
    const weeks = Math.floor(diffInDays / 7);
    return `Hace ${weeks} ${weeks === 1 ? "semana" : "semanas"}`;
  }
  if (diffInDays < 365) {
    const months = Math.floor(diffInDays / 30);
    return `Hace ${months} ${months === 1 ? "mes" : "meses"}`;
  }
  const years = Math.floor(diffInDays / 365);
  return `Hace ${years} ${years === 1 ? "año" : "años"}`;
}

