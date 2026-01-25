/**
 * API Client for NutriTrack Backend
 * Provides helper functions for making authenticated HTTP requests
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3001/api/v1";

const TOKEN_KEY = "nutritrack_token";

/**
 * Get authentication token from localStorage
 */
export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Set authentication token in localStorage and cookie
 */
export function setAuthToken(token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
  // Also set in cookie for server-side access (middleware)
  document.cookie = `${TOKEN_KEY}=${token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`;
}

/**
 * Remove authentication token from localStorage and cookie
 */
export function removeAuthToken(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  // Also remove from cookie
  document.cookie = `${TOKEN_KEY}=; path=/; max-age=0; SameSite=Lax`;
}

/**
 * Get headers for authenticated requests
 */
export function getAuthHeaders(): HeadersInit {
  const token = getAuthToken();
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
}

/**
 * Get headers for multipart/form-data requests (file uploads)
 */
export function getMultipartHeaders(): HeadersInit {
  const token = getAuthToken();
  const headers: HeadersInit = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

/**
 * Make an authenticated API request
 */
export async function apiRequest<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const headers = getAuthHeaders();
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      ...headers,
      ...options?.headers,
    },
  });

  // Handle 401 Unauthorized
  if (response.status === 401) {
    removeAuthToken();
    if (typeof window !== "undefined") {
      window.location.href = "/auth/signin";
    }
    throw new Error("Unauthorized");
  }

  // Handle other errors
  if (!response.ok) {
    let errorMessage = `HTTP ${response.status}`;
    try {
      const error = await response.json().catch(() => ({}));
      errorMessage = error.error || error.message || errorMessage;
    } catch {
      // If response is not JSON, use status text
      errorMessage = response.statusText || errorMessage;
    }
    throw new Error(errorMessage);
  }

  // Handle empty responses (204 No Content)
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

/**
 * Make a multipart/form-data request (for file uploads)
 */
export async function apiMultipartRequest<T>(
  endpoint: string,
  formData: FormData
): Promise<T> {
  const headers = getMultipartHeaders();
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: "POST",
    headers,
    body: formData,
  });

  // Handle 401 Unauthorized
  if (response.status === 401) {
    removeAuthToken();
    if (typeof window !== "undefined") {
      window.location.href = "/auth/signin";
    }
    throw new Error("Unauthorized");
  }

  // Handle other errors
  if (!response.ok) {
    let errorMessage = `HTTP ${response.status}`;
    try {
      const error = await response.json().catch(() => ({}));
      errorMessage = error.error || error.message || errorMessage;
    } catch {
      errorMessage = response.statusText || errorMessage;
    }
    throw new Error(errorMessage);
  }

  return response.json();
}

/**
 * Transcribe audio file using OpenAI Whisper
 */
export async function transcribeAudio(
  audioFile: File
): Promise<{ transcription: string }> {
  const formData = new FormData();
  formData.append("audio", audioFile);

  return apiMultipartRequest<{ transcription: string }>(
    "/patients/me/transcribe-audio",
    formData
  );
}

/**
 * Synthesize description from transcription using GPT-4o
 */
export async function synthesizeDescription(
  transcription: string,
  context: "meal" | "activity"
): Promise<{ description: string; questions?: string[] }> {
  return apiRequest<{ description: string; questions?: string[] }>(
    "/patients/me/synthesize-description",
    {
      method: "POST",
      body: JSON.stringify({ transcription, context }),
    }
  );
}

/**
 * Edit description using natural language commands (chatbot-style)
 */
export async function editDescription(
  description: string,
  command: string,
  context: "meal" | "activity"
): Promise<{ description: string }> {
  return apiRequest<{ description: string }>(
    "/patients/me/edit-description",
    {
      method: "POST",
      body: JSON.stringify({ description, command, context }),
    }
  );
}

/**
 * Get nutrition table for a meal photo (nutritionist only)
 */
export async function getNutritionTable(
  patientId: string,
  photoId: string
): Promise<{
  title: string;
  items: Array<{
    element: string;
    portion: string;
    macro: string;
    calories: number;
  }>;
}> {
  return apiRequest<{
    title: string;
    items: Array<{
      element: string;
      portion: string;
      macro: string;
      calories: number;
    }>;
  }>(`/patients/${patientId}/meal-photos/${photoId}/nutrition-table`);
}

