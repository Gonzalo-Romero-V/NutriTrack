"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Container } from "@/components/ui/container";
import { LogoCombined } from "@/components/ui/logo-combined";
import { apiRequest, setAuthToken } from "@/lib/api-client";
import { mockDataAPI } from "@/lib/mock-data";
import { toast } from "sonner";

export default function GoogleCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"loading" | "error">("loading");
  const processedRef = useRef(false);

  useEffect(() => {
    // Prevent duplicate processing (React StrictMode in development)
    if (processedRef.current) {
      return;
    }
    
    processedRef.current = true;
    
    const handleCallback = async () => {
      try {
        // Get authorization code from URL
        const code = searchParams.get("code");
        const error = searchParams.get("error");

        if (error) {
          throw new Error(`Google authentication failed: ${error}`);
        }

        if (!code) {
          throw new Error("No authorization code received");
        }

        // Get code_verifier from sessionStorage (for PKCE)
        const codeVerifier = sessionStorage.getItem("oauth_code_verifier");
        if (codeVerifier) {
          sessionStorage.removeItem("oauth_code_verifier");
        }

        // Send code to backend for exchange
        const response = await apiRequest<{
          token: string;
          user: any;
        }>("/auth/google/callback", {
          method: "POST",
          body: JSON.stringify({ 
            code,
            ...(codeVerifier && { code_verifier: codeVerifier }),
          }),
        });

        // Save token
        setAuthToken(response.token);

        // Transform and save user (using existing transform logic)
        const user: any = {
          id: response.user.id,
          email: response.user.email,
          role: response.user.role || null,
          name: response.user.name,
        };

        if (response.user.patientData) {
          user.patientData = {
            name: response.user.patientData.name,
            age: response.user.patientData.age,
            gender: response.user.patientData.gender,
            height: response.user.patientData.height,
            initialWeight: response.user.patientData.initialWeight,
            nutritionistId: response.user.patientData.nutritionistId || undefined,
          };
          if (response.user.patientData.nutritionistCode) {
            user.nutritionistCode = response.user.patientData.nutritionistCode;
          }
        }

        if (response.user.nutritionistData) {
          user.nutritionistData = {
            code: response.user.nutritionistData.code,
          };
          user.nutritionistCode = response.user.nutritionistData.code;
        }

        mockDataAPI.setCurrentUser(user);

        toast.success("Inicio de sesión exitoso");

        // Redirect based on user state
        setTimeout(() => {
          let redirectPath = "/onboarding/seleccion-rol";
          if (!user.role) {
            redirectPath = "/onboarding/seleccion-rol";
          } else if (user.role === "PATIENT") {
            // Check if onboarding is complete
            if (user.patientData?.nutritionistId) {
              redirectPath = "/dashboard";
            } else {
              redirectPath = "/onboarding/paciente";
            }
          } else {
            redirectPath = "/dashboard";
          }
          
          router.push(redirectPath);
        }, 500);
      } catch (error: any) {
        console.error("Google OAuth callback error:", error);
        setStatus("error");
        const errorMessage = error.message || error.response?.data?.error || "Error al iniciar sesión con Google";
        toast.error(errorMessage);
        
        setTimeout(() => {
          router.push("/auth/signin");
        }, 2000);
      }
    };

    handleCallback();
  }, [searchParams, router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-neutral-50">
      <Container className="flex flex-col items-center">
        <div className="w-full max-w-md space-y-8 rounded-lg bg-white p-8 shadow-lg">
          <div className="flex justify-center">
            <LogoCombined size="md" color="primary" />
          </div>

          <div className="text-center">
            {status === "loading" ? (
              <>
                <h2 className="text-xl font-semibold text-neutral-900">
                  Procesando autenticación...
                </h2>
                <p className="mt-2 text-sm text-neutral-500">
                  Por favor espera mientras completamos tu inicio de sesión
                </p>
              </>
            ) : (
              <>
                <h2 className="text-xl font-semibold text-red-600">
                  Error en la autenticación
                </h2>
                <p className="mt-2 text-sm text-neutral-500">
                  Redirigiendo a la página de inicio de sesión...
                </p>
              </>
            )}
          </div>
        </div>
      </Container>
    </div>
  );
}

