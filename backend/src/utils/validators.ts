import { z } from 'zod';

export const emailSchema = z.string().email('Invalid email format');

export const googleAuthRequestSchema = z.object({
  email: emailSchema,
  name: z.string().optional(),
});

export const googleCallbackSchema = z.object({
  code: z.string().min(1, 'Authorization code is required'),
  code_verifier: z.string().optional(),
});

export const roleUpdateSchema = z.object({
  role: z.enum(['PATIENT', 'NUTRITIONIST']),
});

export const createPatientSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  age: z.number().int().min(1).max(120),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  height: z.number().min(50).max(250),
  initialWeight: z.number().min(20).max(300),
});

export const linkNutritionistSchema = z.object({
  code: z.string().regex(/^NTR-[A-Z0-9]{6}$/, 'Invalid nutritionist code format'),
});

export const createWeightRecordSchema = z.object({
  weight: z
    .number({
      required_error: "El peso es requerido",
      invalid_type_error: "El peso debe ser un número válido",
    })
    .min(20, "El peso mínimo permitido es 20 kg")
    .max(300, "El peso máximo permitido es 300 kg"),
  height: z
    .number({
      invalid_type_error: "La altura debe ser un número válido",
    })
    .min(50, "La altura mínima permitida es 50 cm")
    .max(250, "La altura máxima permitida es 250 cm")
    .optional()
    .nullable(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const createPhysicalActivitySchema = z.object({
  description: z.string().min(1, 'Description is required'),
  estimatedCalories: z.number().int().nonnegative('Estimated calories must be 0 or greater').optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const createCalorieEntrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  calories: z.number().int().positive('Calories must be greater than 0'),
});

export const createRecommendationSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  content: z.string().min(1, 'Content is required'),
});

export const recommendationsQuerySchema = z.object({
  type: z.enum(['ALL', 'NUTRITIONIST', 'AI']).optional(),
});

export const updateMealPhotoCaloriesSchema = z.object({
  calories: z.number().int().positive('Calories must be greater than 0'),
});

export const updatePhysicalActivityCaloriesSchema = z.object({
  estimatedCalories: z.number().int().positive('Estimated calories must be greater than 0'),
});

export const synthesizeDescriptionSchema = z.object({
  transcription: z.string().min(1, 'Transcription is required').max(2000, 'Transcription must be 2000 characters or less'),
  context: z.enum(['meal', 'activity'], {
    errorMap: () => ({ message: 'Context must be either "meal" or "activity"' }),
  }),
});

export const editDescriptionSchema = z.object({
  description: z.string().min(1, 'Description is required').max(2000, 'Description must be 2000 characters or less'),
  command: z.string().min(1, 'Command is required').max(500, 'Command must be 500 characters or less'),
  context: z.enum(['meal', 'activity'], {
    errorMap: () => ({ message: 'Context must be either "meal" or "activity"' }),
  }),
});

