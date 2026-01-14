/**
 * Authentication system
 * Connects to backend API for user authentication
 */

import { apiRequest, setAuthToken, removeAuthToken } from "./api-client";
import { mockDataAPI, type User } from "./mock-data";

const STORAGE_KEY = "nutritrack_user";
const ONBOARDING_KEY = "nutritrack_onboarding_complete";

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  hasRole: boolean;
  onboardingComplete: boolean;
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
    // Include nutritionistCode if available (for UI display)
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
 * Get current authentication state
 * @param request - Optional NextRequest for server-side token access
 */
export async function getAuthState(request?: any): Promise<AuthState> {
  let token: string | null = null;
  
  if (typeof window === "undefined") {
    // Server-side: get token from cookie
    if (request) {
      const cookieHeader = request.headers.get("cookie") || "";
      const cookies = cookieHeader.split(";").reduce((acc: Record<string, string>, cookie: string) => {
        const [key, value] = cookie.trim().split("=");
        if (key && value) acc[key] = value;
        return acc;
      }, {});
      token = cookies["nutritrack_token"] || null;
    }
    
    if (!token) {
      return {
        user: null,
        isAuthenticated: false,
        hasRole: false,
        onboardingComplete: false,
      };
    }
  } else {
    // Client-side: get token from localStorage
    token = localStorage.getItem("nutritrack_token");
    if (!token) {
      return {
        user: null,
        isAuthenticated: false,
        hasRole: false,
        onboardingComplete: false,
      };
    }
  }

  try {
    if (typeof window === "undefined") {
      // Server-side: just check if token exists (don't verify it here for performance)
      // The client will verify the token when the page loads
      return {
        user: null,
        isAuthenticated: !!token, // Assume authenticated if token exists
        hasRole: false, // Will be determined on client-side
        onboardingComplete: false, // Will be determined on client-side
      };
    }
    
    // Client-side: verify token and get user info
    const backendUser = await apiRequest<any>("/auth/me");
    const user = transformBackendUser(backendUser);
    
    // Save to localStorage for compatibility
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));

    const onboardingComplete =
      localStorage.getItem(ONBOARDING_KEY) === "true" || false;

    // Determine onboarding complete based on role
    let isOnboardingComplete = onboardingComplete;
    if (user.role === "PATIENT") {
      isOnboardingComplete =
        !!user.patientData && !!user.patientData.nutritionistId;
    } else if (user.role === "NUTRITIONIST") {
      isOnboardingComplete = !!user.nutritionistData;
    }

    return {
      user,
      isAuthenticated: true,
      hasRole: user.role !== null,
      onboardingComplete: isOnboardingComplete,
    };
  } catch (error) {
    // Token invalid or expired
    removeAuthToken();
    localStorage.removeItem(STORAGE_KEY);
    return {
      user: null,
      isAuthenticated: false,
      hasRole: false,
      onboardingComplete: false,
    };
  }
}

/**
 * Sign in with Google
 */
export async function signInWithGoogle(
  email: string,
  name?: string
): Promise<User> {
  const response = await apiRequest<{
    token: string;
    user: any;
  }>("/auth/google", {
    method: "POST",
    body: JSON.stringify({ email, name }),
  });

  // Save token
  setAuthToken(response.token);

  // Transform and save user
  const user = transformBackendUser(response.user);
  mockDataAPI.setCurrentUser(user);

  return user;
}

/**
 * Set user role
 */
export async function setUserRole(
  userId: string,
  role: "PATIENT" | "NUTRITIONIST"
): Promise<void> {
  const response = await apiRequest<any>("/users/me/role", {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });

  // Transform and update user
  const updatedUser = transformBackendUser(response);
  mockDataAPI.setCurrentUser(updatedUser);
}

/**
 * Complete onboarding
 */
export function completeOnboarding(): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(ONBOARDING_KEY, "true");
  }
}

/**
 * Sign out
 */
export async function signOut(): Promise<void> {
  try {
    // Try to call logout endpoint (may not be implemented)
    await apiRequest("/auth/logout", {
      method: "POST",
    });
  } catch (error) {
    // Ignore errors - logout is best-effort
  } finally {
    // Always clean up client-side
    removeAuthToken();
    if (typeof window !== "undefined") {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(ONBOARDING_KEY);
    }
  }
}

/**
 * Check if route requires authentication
 */
export function requiresAuth(pathname: string): boolean {
  const publicPaths = ["/", "/auth/signin"];
  // Allow all callback routes (e.g., /auth/callback/google)
  if (pathname.startsWith("/auth/callback")) {
    return false;
  }
  // Allow onboarding routes (user needs to complete onboarding after login)
  if (pathname.startsWith("/onboarding")) {
    return false;
  }
  return !publicPaths.includes(pathname);
}

/**
 * Check if route requires role
 */
export function requiresRole(pathname: string): boolean {
  const rolePaths = [
    "/dashboard",
    "/onboarding",
    "/dashboard/registrar-medidas",
    "/dashboard/registrar-alimentacion",
    "/dashboard/recomendaciones",
    "/dashboard/perfil",
    "/dashboard/paciente",
  ];
  return rolePaths.some((path) => pathname.startsWith(path));
}

/**
 * Get redirect path based on auth state
 * @param pathname - Current pathname
 * @param request - Optional NextRequest for server-side token access
 */
export async function getRedirectPath(
  pathname: string,
  request?: any
): Promise<string | null> {
  const authState = await getAuthState(request);

  // If trying to access protected route without auth
  if (requiresAuth(pathname) && !authState.isAuthenticated) {
    return "/auth/signin";
  }

  // On server-side, if token exists, allow access (client will handle redirects)
  if (typeof window === "undefined" && authState.isAuthenticated) {
    return null; // Allow access, client will handle redirects
  }

  // Client-side: handle redirects based on user state
  // If authenticated but no role
  if (authState.isAuthenticated && !authState.hasRole) {
    if (pathname !== "/onboarding/seleccion-rol") {
      return "/onboarding/seleccion-rol";
    }
    return null;
  }

  // If has role but onboarding not complete
  if (authState.hasRole && !authState.onboardingComplete) {
    if (authState.user?.role === "PATIENT") {
      if (!pathname.startsWith("/onboarding/paciente")) {
        return "/onboarding/paciente";
      }
    } else if (authState.user?.role === "NUTRITIONIST") {
      if (!pathname.startsWith("/onboarding/nutricionista")) {
        return "/onboarding/nutricionista";
      }
    }
    return null;
  }

  // If onboarding complete but trying to access onboarding
  if (authState.onboardingComplete && pathname.startsWith("/onboarding")) {
    return "/dashboard";
  }

  return null;
}

