/**
 * Application Constants
 * Centralized constants for easy maintenance and updates
 */

export const APP_NAME = "NutriTrack";

// Logo paths - Originales (white, para fondos primary/negro)
export const APP_LOGO_LOGOTIPO = "/NT_logotipo.svg"; // Solo texto
export const APP_LOGO_ISOTIPO = "/NT_isotipo.svg"; // Solo símbolo
export const APP_LOGO_ISOLOGOTIPO = "/NT_isologotipo.svg"; // Símbolo + texto

// Logo paths - Variantes Primary (color #57b1a5, para fondos blancos)
export const APP_LOGO_LOGOTIPO_PRIMARY = "/NT_logotipo-primary.svg";
export const APP_LOGO_ISOTIPO_PRIMARY = "/NT_isotipo-primary.svg";
export const APP_LOGO_ISOLOGOTIPO_PRIMARY = "/NT_isologotipo-primary.svg";

// Logo paths - Variantes Neutral (color negro, para fondos blancos)
export const APP_LOGO_LOGOTIPO_NEUTRAL = "/NT_logotipo-neutral.svg";
export const APP_LOGO_ISOTIPO_NEUTRAL = "/NT_isotipo-neutral.svg";
export const APP_LOGO_ISOLOGOTIPO_NEUTRAL = "/NT_isologotipo-neutral.svg";

// Mantener compatibilidad temporal
export const APP_LOGO_PATH = APP_LOGO_ISOLOGOTIPO;

// Actividades físicas y estimación de calorías (mock)
export const ACTIVITY_CALORIES: Record<string, number> = {
  caminar: 200,
  caminé: 200,
  caminando: 200,
  correr: 500,
  corrí: 500,
  corriendo: 500,
  gimnasio: 400,
  pesas: 350,
  nadar: 450,
  nadando: 450,
  ciclismo: 400,
  bicicleta: 400,
  yoga: 150,
  pilates: 200,
  baile: 300,
  bailando: 300,
  escalada: 500,
  tenis: 400,
  fútbol: 500,
  básquet: 500,
  trotar: 350,
  trotando: 350,
};

// Estimación base de calorías por hora de actividad moderada
export const BASE_CALORIES_PER_HOUR = 300;

// Rangos de IMC
export const BMI_RANGES = {
  UNDERWEIGHT: { min: 0, max: 18.5, label: "Bajo peso", color: "warning" },
  NORMAL: { min: 18.5, max: 25, label: "Normal", color: "success" },
  OVERWEIGHT: { min: 25, max: 30, label: "Sobrepeso", color: "warning" },
  OBESE: { min: 30, max: 100, label: "Obesidad", color: "error" },
} as const;
