"use client";

import { useEffect, useState } from "react";
import { mockDataAPI, type User, type WeightRecord, type MealPhoto, type PhysicalActivity, type CalorieEntry, type Recommendation } from "@/lib/mock-data";

export function useCurrentUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const currentUser = await mockDataAPI.getCurrentUser();
        setUser(currentUser);
      } catch (error) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  const updateUser = (updatedUser: User) => {
    mockDataAPI.setCurrentUser(updatedUser);
    setUser(updatedUser);
  };

  return { user, loading, updateUser };
}

export function useWeightRecords(patientId: string | undefined) {
  const [records, setRecords] = useState<WeightRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!patientId) {
      setLoading(false);
      return;
    }

    const loadRecords = async () => {
      try {
        const weightRecords = await mockDataAPI.getWeightRecords(patientId);
        setRecords(weightRecords);
      } catch (error) {
        setRecords([]);
      } finally {
        setLoading(false);
      }
    };

    loadRecords();
    
    // Refresh data every 30 seconds
    const interval = setInterval(() => {
      loadRecords();
    }, 30000);

    return () => clearInterval(interval);
  }, [patientId]);

  const addRecord = async (record: Omit<WeightRecord, "id">) => {
    if (!patientId) return;
    try {
      // Add the record to backend (upsert: creates or updates)
      await mockDataAPI.addWeightRecord(patientId, record);
      // Wait for backend to process, then fetch updated records
      // This ensures we have the latest data including the new record
      const updatedRecords = await mockDataAPI.getWeightRecords(patientId);
      // Update state with sorted records
      setRecords(updatedRecords);
    } catch (error) {
      // Error handling can be added here if needed
      // On error, refetch to ensure consistency
      try {
        const currentRecords = await mockDataAPI.getWeightRecords(patientId);
        setRecords(currentRecords);
      } catch (refetchError) {
        // If refetch also fails, keep current state
      }
    }
  };

  const getRecordByDate = (date: string): WeightRecord | undefined => {
    // Normalize date to YYYY-MM-DD format for comparison
    const normalizedDate = date.split('T')[0];
    return records.find((record) => record.date === normalizedDate);
  };

  return { records, loading, addRecord, getRecordByDate };
}

export function useMealPhotos(patientId: string | undefined) {
  const [photos, setPhotos] = useState<MealPhoto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!patientId) {
      setLoading(false);
      return;
    }
    const loadPhotos = async () => {
      try {
        const mealPhotos = await mockDataAPI.getMealPhotos(patientId);
        setPhotos(mealPhotos);
      } catch (error) {
        setPhotos([]);
      } finally {
        setLoading(false);
      }
    };
    loadPhotos();
  }, [patientId]);

  const addPhotos = async (
    files: File[],
    date?: string,
    descriptions?: (string | undefined)[]
  ) => {
    if (!patientId) return;
    try {
      await mockDataAPI.addMealPhotos(patientId, files, date, descriptions);
      const updatedPhotos = await mockDataAPI.getMealPhotos(patientId);
      setPhotos(updatedPhotos);
    } catch (error) {
      // Error handling can be added here if needed
    }
  };

  const updatePhotoCalories = async (photoId: string, calories: number) => {
    if (!patientId) return;
    try {
      await mockDataAPI.updateMealPhotoCalories(patientId, photoId, calories);
      const updatedPhotos = await mockDataAPI.getMealPhotos(patientId);
      setPhotos(updatedPhotos);
    } catch (error) {
      // Error handling can be added here if needed
    }
  };

  return { photos, loading, addPhotos, updatePhotoCalories };
}

export function usePhysicalActivities(patientId: string | undefined) {
  const [activities, setActivities] = useState<PhysicalActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!patientId) {
      setLoading(false);
      return;
    }
    const loadActivities = async () => {
      try {
        const physicalActivities = await mockDataAPI.getPhysicalActivities(
          patientId
        );
        setActivities(physicalActivities);
      } catch (error) {
        setActivities([]);
      } finally {
        setLoading(false);
      }
    };
    loadActivities();
  }, [patientId]);

  const addActivity = async (description: string, date: string) => {
    if (!patientId) return;
    try {
      const newActivity = await mockDataAPI.addPhysicalActivity(patientId, {
        description,
        date,
      });
      const updatedActivities = await mockDataAPI.getPhysicalActivities(
        patientId
      );
      setActivities(updatedActivities);
      return newActivity;
    } catch (error) {
      // Error handling can be added here if needed
      return null;
    }
  };

  const updateActivityCalories = async (activityId: string, calories: number) => {
    if (!patientId) return;
    try {
      await mockDataAPI.updatePhysicalActivityCalories(patientId, activityId, calories);
      const updatedActivities = await mockDataAPI.getPhysicalActivities(patientId);
      setActivities(updatedActivities);
    } catch (error) {
      // Error handling can be added here if needed
    }
  };

  return { activities, loading, addActivity, updateActivityCalories };
}

export function useCalorieEntries(patientId: string | undefined) {
  const [entries, setEntries] = useState<CalorieEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!patientId) {
      setLoading(false);
      return;
    }
    const loadEntries = async () => {
      try {
        const calorieEntries = await mockDataAPI.getCalorieEntries(patientId);
        setEntries(calorieEntries);
      } catch (error) {
        setEntries([]);
      } finally {
        setLoading(false);
      }
    };
    loadEntries();
  }, [patientId]);

  const addEntry = async (entry: Omit<CalorieEntry, "id">) => {
    if (!patientId) return;
    try {
      await mockDataAPI.addCalorieEntry(patientId, entry);
      const updatedEntries = await mockDataAPI.getCalorieEntries(patientId);
      setEntries(updatedEntries);
    } catch (error) {
      // Error handling can be added here if needed
    }
  };

  return { entries, loading, addEntry };
}

export function useRecommendations(
  patientId: string | undefined,
  type?: "ALL" | "NUTRITIONIST" | "AI"
) {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!patientId) {
      setLoading(false);
      return;
    }
    const loadRecommendations = async () => {
      try {
        const recs = await mockDataAPI.getRecommendations(patientId, type);
        setRecommendations(recs);
      } catch (error) {
        setRecommendations([]);
      } finally {
        setLoading(false);
      }
    };
    loadRecommendations();
  }, [patientId, type]);

  const addRecommendation = async (
    recommendation: Omit<Recommendation, "id" | "read">
  ) => {
    if (!patientId) return;
    try {
      await mockDataAPI.addRecommendation(patientId, recommendation);
      const updatedRecs = await mockDataAPI.getRecommendations(patientId, type);
      setRecommendations(updatedRecs);
    } catch (error) {
      // Error handling can be added here if needed
    }
  };

  const markAsRead = async (recommendationId: string) => {
    if (!patientId) return;
    try {
      await mockDataAPI.markRecommendationAsRead(patientId, recommendationId);
      const updatedRecs = await mockDataAPI.getRecommendations(patientId, type);
      setRecommendations(updatedRecs);
    } catch (error) {
      // Error handling can be added here if needed
    }
  };

  return { recommendations, loading, addRecommendation, markAsRead };
}

export function usePatientsForNutritionist(
  nutritionistId: string | undefined
) {
  const [patients, setPatients] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!nutritionistId) {
      setLoading(false);
      return;
    }
    const loadPatients = async () => {
      try {
        const patientList = await mockDataAPI.getPatientsForNutritionist(
          nutritionistId
        );
        setPatients(patientList);
      } catch (error: any) {
        setPatients([]);
      } finally {
        setLoading(false);
      }
    };
    loadPatients();
  }, [nutritionistId]);

  return { patients, loading };
}

