/**
 * API client for NutriTrack Backend
 * Provides functions to interact with backend endpoints
 */

import { apiRequest, apiMultipartRequest } from "./api-client";
import { estimateCaloriesBurned } from "./calculations";

export type UserRole = "PATIENT" | "NUTRITIONIST";

export interface User {
  id: string;
  email: string;
  role: UserRole;
  name?: string;
  nutritionistCode?: string; // For nutritionists
  patientData?: PatientData;
  nutritionistData?: NutritionistData;
}

export interface PatientData {
  name: string;
  age: number;
  gender: "MALE" | "FEMALE" | "OTHER";
  height: number; // cm
  initialWeight: number; // kg
  nutritionistId?: string;
}

export interface NutritionistData {
  name?: string;
  code: string; // Format: NTR-XXXXXX
}

export interface WeightRecord {
  id: string;
  date: string;
  weight: number; // kg
  height?: number; // cm
  createdAt?: string; // ISO timestamp for sorting records on the same date
}

export interface MealPhoto {
  id: string;
  date: string;
  url: string;
  filename: string;
  description?: string;
  calories?: number; // This comes from calorieEntry, calculated by backend
}

export interface PhysicalActivity {
  id: string;
  date: string;
  description: string;
  estimatedCalories: number;
}

export interface CalorieEntry {
  id: string;
  date: string;
  calories: number;
  source: "NUTRITIONIST" | "SYSTEM";
}

export interface Recommendation {
  id: string;
  patientId: string;
  date: string;
  title: string;
  content: string;
  type: "NUTRITIONIST" | "AI";
  read: boolean;
}


/**
 * Transform backend user response to frontend User format
 */
function transformBackendUser(backendUser: any): User {
  const user: User = {
    id: backendUser.id,
    email: backendUser.email,
    role: backendUser.role || null,
    name: backendUser.name,
  };

  if (backendUser.patientData) {
    user.patientData = {
      name: backendUser.patientData.name,
      age: backendUser.patientData.age,
      gender: backendUser.patientData.gender,
      height: backendUser.patientData.height,
      initialWeight: backendUser.patientData.initialWeight,
      nutritionistId: backendUser.patientData.nutritionistId || undefined,
    };
    if (backendUser.patientData.nutritionistCode) {
      user.nutritionistCode = backendUser.patientData.nutritionistCode;
    }
  }

  if (backendUser.nutritionistData) {
    user.nutritionistData = {
      code: backendUser.nutritionistData.code,
    };
    user.nutritionistCode = backendUser.nutritionistData.code;
  }

  return user;
}

/**
 * Get patient dashboard data (consolidated endpoint)
 */
export async function getPatientDashboard(): Promise<{
  patient: PatientData;
  weightRecords: WeightRecord[];
  calorieEntries: CalorieEntry[];
  physicalActivities: PhysicalActivity[];
  recommendations: Recommendation[];
}> {
  // Check if user is a patient before making the request
  const currentUser = await mockDataAPI.getCurrentUser();
  if (!currentUser || currentUser.role !== "PATIENT") {
    // Return empty data if user is not a patient
    throw new Error("User is not a patient");
  }

  const response = await apiRequest<{
    patient: any;
    weightRecords: any[];
    calorieEntries: any[];
    physicalActivities: any[];
    recommendations: any[];
  }>("/patients/me/dashboard");

  return {
    patient: {
      name: response.patient.name,
      age: response.patient.age,
      gender: response.patient.gender,
      height: response.patient.height,
      initialWeight: response.patient.initialWeight,
      nutritionistId: response.patient.nutritionistId || undefined,
    },
    weightRecords: response.weightRecords
      .map((r) => ({
        id: r.id,
        date: r.date,
        weight: r.weight,
        height: r.height || undefined,
        createdAt: r.createdAt,
      }))
      .sort((a, b) => {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        return dateA - dateB;
      }),
    calorieEntries: response.calorieEntries.map((e) => ({
      id: e.id,
      date: e.date,
      calories: e.calories,
      source: "NUTRITIONIST" as const, // Backend only has NUTRITIONIST
    })),
    physicalActivities: response.physicalActivities.map((a) => ({
      id: a.id,
      date: a.date,
      description: a.description,
      estimatedCalories: a.estimatedCalories,
    })),
    recommendations: response.recommendations.map((r) => ({
      id: r.id,
      patientId: r.patientId,
      date: r.date,
      title: r.title,
      content: r.content,
      type: r.type,
      read: r.read,
    })),
  };
}

// API-like functions to access backend data
export const mockDataAPI = {
  // User functions
  getCurrentUser: async (): Promise<User | null> => {
    if (typeof window === "undefined") return null;
    const token = localStorage.getItem("nutritrack_token");
    if (!token) return null;

    try {
      const backendUser = await apiRequest<any>("/auth/me");
      const user = transformBackendUser(backendUser);
      // Save to localStorage for compatibility
      localStorage.setItem("nutritrack_user", JSON.stringify(user));
      return user;
    } catch (error) {
      return null;
    }
  },

  setCurrentUser: (user: User): void => {
    if (typeof window === "undefined") return;
    localStorage.setItem("nutritrack_user", JSON.stringify(user));
  },

  getUserById: async (id: string): Promise<User | undefined> => {
    try {
      const response = await apiRequest<{
        patient: any;
        weightRecords: any[];
        calorieEntries: any[];
        physicalActivities: any[];
        mealPhotos: any[];
        recommendations: any[];
      }>(`/patients/${id}`);

      // Transform to User format
      const user: User = {
        id: response.patient.id,
        email: "", // Not in response
        role: "PATIENT" as const,
        patientData: {
          name: response.patient.name,
          age: response.patient.age,
          gender: response.patient.gender,
          height: response.patient.height,
          initialWeight: response.patient.initialWeight,
        },
      };

      return user;
    } catch (error) {
      return undefined;
    }
  },

  createPatient: async (patientData: PatientData): Promise<User> => {
    const response = await apiRequest<any>("/patients", {
      method: "POST",
      body: JSON.stringify({
        name: patientData.name,
        age: patientData.age,
        gender: patientData.gender,
        height: patientData.height,
        initialWeight: patientData.initialWeight,
      }),
    });

    // Get updated user from API
    const backendUser = await apiRequest<any>("/auth/me");
    return transformBackendUser(backendUser);
  },

  getNutritionistByCode: async (code: string): Promise<User | undefined> => {
    try {
      // Try to link nutritionist - endpoint validates code
      await apiRequest<any>("/patients/me/link-nutritionist", {
        method: "POST",
        body: JSON.stringify({ code: code }),
      });

      // If successful, get updated user to return nutritionist info
      const backendUser = await apiRequest<any>("/auth/me");
      const user = transformBackendUser(backendUser);
      
      // Return user to indicate success (even though we don't have full nutritionist details)
      // The important part is that linking was successful
      return user;
    } catch (error) {
      // Code invalid or other error - return undefined to indicate failure
      return undefined;
    }
  },

  // Weight records
  getWeightRecords: async (patientId: string): Promise<WeightRecord[]> => {
    const currentUser = await mockDataAPI.getCurrentUser();
    
    try {
      // If user is a nutritionist viewing a patient, use patient detail endpoint
      if (currentUser && currentUser.role === "NUTRITIONIST") {
        const response = await apiRequest<{
          weightRecords: any[];
        }>(`/patients/${patientId}`);
        
        return response.weightRecords
          .map((r) => ({
            id: r.id,
            date: r.date,
            weight: r.weight,
            height: r.height || undefined,
            createdAt: r.createdAt,
          }))
          .sort((a, b) => {
            const dateA = new Date(a.date).getTime();
            const dateB = new Date(b.date).getTime();
            if (dateA !== dateB) {
              return dateA - dateB;
            }
            // If same date, sort by createdAt DESC (most recent first)
            const createdAtA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const createdAtB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return createdAtB - createdAtA;
          });
      }
      
      // For patient viewing own data, use dashboard endpoint
      const dashboard = await getPatientDashboard();
      // Ensure explicit sorting by date ASC, then by createdAt DESC for same date
      return dashboard.weightRecords.sort((a, b) => {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        if (dateA !== dateB) {
          return dateA - dateB;
        }
        // If same date, sort by createdAt DESC (most recent first)
        const createdAtA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const createdAtB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return createdAtB - createdAtA;
      });
    } catch {
      return [];
    }
  },

  addWeightRecord: async (
    patientId: string,
    record: Omit<WeightRecord, "id">
  ): Promise<void> => {
    // Convert date from ISO string to YYYY-MM-DD if needed
    const date =
      record.date && record.date.includes("T")
        ? record.date.split("T")[0]
        : record.date || undefined;

    await apiRequest("/patients/me/weight-records", {
      method: "POST",
      body: JSON.stringify({
        weight: record.weight,
        height: record.height,
        date,
      }),
    });
  },

  // Meal photos
  getMealPhotos: async (patientId: string): Promise<MealPhoto[]> => {
    // Check if current user is a patient - if so, mealPhotos are not available via /patients/{id}
    // Dashboard endpoint doesn't return mealPhotos, so return empty array for patients
    const currentUser = await mockDataAPI.getCurrentUser();
    if (currentUser?.role === "PATIENT") {
      // Dashboard endpoint doesn't return mealPhotos, and /patients/{id} requires nutritionist role
      // Return empty array for patients (mealPhotos not used in patient dashboard anyway)
      return [];
    }
    
    try {
      // For nutritionist viewing patient, use patientId param
      const response = await apiRequest<{
        mealPhotos: any[];
      }>(`/patients/${patientId}`);
      return response.mealPhotos.map((p) => ({
        id: p.id,
        date: p.date,
        url: p.url,
        filename: p.filename,
        description: p.description,
        calories: p.calories || undefined,
      }));
    } catch (error: any) {
      // If endpoint fails, return empty array
      return [];
    }
  },

  addMealPhotos: async (
    patientId: string,
    files: File[],
    date?: string,
    descriptions?: (string | undefined)[]
  ): Promise<void> => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("files", file);
    });
    if (date) {
      formData.append("date", date);
    }
    // Append descriptions as array
    if (descriptions && descriptions.length > 0) {
      descriptions.forEach((desc) => {
        formData.append("descriptions", desc || "");
      });
    }

    await apiMultipartRequest("/patients/me/meal-photos", formData);
  },

  updateMealPhotoCalories: async (
    patientId: string,
    photoId: string,
    calories: number
  ): Promise<void> => {
    await apiRequest(`/patients/${patientId}/meal-photos/${photoId}/calories`, {
      method: "PATCH",
      body: JSON.stringify({
        calories,
      }),
    });
  },

  // Physical activities
  getPhysicalActivities: async (
    patientId: string
  ): Promise<PhysicalActivity[]> => {
    // Check if current user is a patient - if so, use dashboard endpoint directly
    const currentUser = await mockDataAPI.getCurrentUser();
    if (currentUser?.role === "PATIENT") {
      // Use dashboard endpoint directly for patients
      try {
        const dashboard = await getPatientDashboard();
        return dashboard.physicalActivities;
      } catch (error: any) {
        return [];
      }
    }
    
    try {
      // For nutritionist viewing patient, use patient detail endpoint
      const response = await apiRequest<{
        physicalActivities: any[];
      }>(`/patients/${patientId}`);
      return response.physicalActivities.map((a) => ({
        id: a.id,
        date: a.date,
        description: a.description,
        estimatedCalories: a.estimatedCalories,
      }));
    } catch (error: any) {
      return [];
    }
  },

  addPhysicalActivity: async (
    patientId: string,
    activity: Omit<PhysicalActivity, "id" | "estimatedCalories">
  ): Promise<PhysicalActivity> => {
    // Backend will estimate calories with AI if not provided
    // Convert date from ISO string to YYYY-MM-DD if needed
    const date =
      activity.date && activity.date.includes("T")
        ? activity.date.split("T")[0]
        : activity.date || undefined;

    const response = await apiRequest<{
      id: string;
      patientId: string;
      date: string;
      description: string;
      estimatedCalories: number;
      aiEstimated?: boolean;
      questions?: string[];
    }>("/patients/me/physical-activities", {
      method: "POST",
      body: JSON.stringify({
        description: activity.description,
        date,
      }),
    });

    return {
      id: response.id,
      date: response.date,
      description: response.description,
      estimatedCalories: response.estimatedCalories,
      aiEstimated: response.aiEstimated,
      questions: response.questions,
    };
  },

  updatePhysicalActivityCalories: async (
    patientId: string,
    activityId: string,
    calories: number
  ): Promise<void> => {
    await apiRequest(`/patients/${patientId}/physical-activities/${activityId}/calories`, {
      method: "PATCH",
      body: JSON.stringify({
        estimatedCalories: calories,
      }),
    });
  },

  // Calorie entries
  getCalorieEntries: async (patientId: string): Promise<CalorieEntry[]> => {
    // Check if current user is a patient - if so, use dashboard endpoint directly
    const currentUser = await mockDataAPI.getCurrentUser();
    if (currentUser?.role === "PATIENT") {
      // Use dashboard endpoint directly for patients
      try {
        const dashboard = await getPatientDashboard();
        return dashboard.calorieEntries;
      } catch (error: any) {
        return [];
      }
    }
    
    try {
      // For nutritionist viewing patient, use patient detail endpoint
      const response = await apiRequest<{
        calorieEntries: any[];
      }>(`/patients/${patientId}`);
      return response.calorieEntries.map((e) => ({
        id: e.id,
        date: e.date,
        calories: e.calories,
        source: "NUTRITIONIST" as const, // Backend only has NUTRITIONIST
      }));
    } catch (error: any) {
      return [];
    }
  },

  addCalorieEntry: async (
    patientId: string,
    entry: Omit<CalorieEntry, "id">
  ): Promise<void> => {
    // Convert date from ISO string to YYYY-MM-DD if needed
    const date =
      entry.date && entry.date.includes("T")
        ? entry.date.split("T")[0]
        : entry.date;

    await apiRequest(`/patients/${patientId}/calorie-entries`, {
      method: "PUT",
      body: JSON.stringify({
        date,
        calories: entry.calories,
      }),
    });
  },

  // Recommendations
  getRecommendations: async (
    patientId: string,
    type?: "ALL" | "NUTRITIONIST" | "AI"
  ): Promise<Recommendation[]> => {
    const currentUser = await mockDataAPI.getCurrentUser();
    
    // If user is not a patient, don't try to fetch patient data
    if (!currentUser || currentUser.role !== "PATIENT") {
      return [];
    }
    
    try {
      // Try patient recommendations endpoint (for patient viewing own)
      const queryParam = type && type !== "ALL" ? `?type=${type}` : "";
      const response = await apiRequest<{
        recommendations: any[];
      }>(`/patients/me/recommendations${queryParam}`);

      return response.recommendations.map((r) => ({
        id: r.id,
        patientId: r.patientId,
        date: r.date,
        title: r.title,
        content: r.content,
        type: r.type,
        read: r.read,
      }));
    } catch (error) {
      // Fallback to patient detail endpoint (for nutritionist viewing patient)
      const response = await apiRequest<{
        recommendations: any[];
      }>(`/patients/${patientId}`);

      let recommendations = response.recommendations.map((r) => ({
        id: r.id,
        patientId: r.patientId,
        date: r.date,
        title: r.title,
        content: r.content,
        type: r.type,
        read: r.read,
      }));

      // Filter by type if specified
      if (type && type !== "ALL") {
        recommendations = recommendations.filter((r) => r.type === type);
      }

      return recommendations;
    }
  },

  addRecommendation: async (
    patientId: string,
    recommendation: Omit<Recommendation, "id" | "read">
  ): Promise<void> => {
    await apiRequest(`/patients/${patientId}/recommendations`, {
      method: "POST",
      body: JSON.stringify({
        title: recommendation.title,
        content: recommendation.content,
      }),
    });
  },

  markRecommendationAsRead: async (
    patientId: string,
    recommendationId: string
  ): Promise<void> => {
    await apiRequest(
      `/patients/me/recommendations/${recommendationId}/read`,
      {
        method: "PATCH",
      }
    );
  },

  // Get patients for nutritionist
  getPatientsForNutritionist: async (
    nutritionistId: string
  ): Promise<User[]> => {
    const response = await apiRequest<{
      patients: any[];
    }>("/nutritionists/me/patients");

    return response.patients.map((p) => ({
      id: p.id,
      email: "", // Not in response
      role: "PATIENT" as const,
      patientData: {
        name: p.name,
        age: p.age,
        gender: p.gender,
        height: p.height,
        initialWeight: p.initialWeight,
      },
    }));
  },
};

