import { Router, Response } from 'express';
import prisma from '../utils/prisma';
import { 
  createPatientSchema, 
  linkNutritionistSchema,
  createWeightRecordSchema,
  createPhysicalActivitySchema,
  createRecommendationSchema,
  recommendationsQuerySchema,
  createCalorieEntrySchema,
  updateMealPhotoCaloriesSchema,
  updatePhysicalActivityCaloriesSchema,
  synthesizeDescriptionSchema,
  editDescriptionSchema,
} from '../utils/validators';
import { AppError } from '../middleware/error.middleware';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.middleware';
import { validateNutritionistCodeFormat } from '../utils/nutritionist-code';
import { parseLocalDate, isValidDateRange, getTodayUTC } from '../utils/date-helpers';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { transcribeAudio, synthesizeDescription, editDescription, generateNutritionTable, estimateCaloriesBurned } from '../services/openai.service';

const router = Router();

// Helper functions
async function getPatientFromUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { patient: true },
  });
  
  if (!user || user.role !== 'PATIENT') {
    throw new AppError('User is not a patient', 403);
  }
  
  if (!user.patient) {
    throw new AppError('Patient profile not found', 404);
  }
  
  return user.patient;
}

async function getNutritionistFromUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { nutritionist: true },
  });
  
  if (!user || user.role !== 'NUTRITIONIST') {
    throw new AppError('User is not a nutritionist', 403);
  }
  
  if (!user.nutritionist) {
    throw new AppError('Nutritionist profile not found', 404);
  }
  
  return user.nutritionist;
}

async function verifyPatientBelongsToNutritionist(patientId: string, nutritionistId: string) {
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
  });
  
  if (!patient) {
    throw new AppError('Patient not found', 404);
  }
  
  if (patient.nutritionistId !== nutritionistId) {
    throw new AppError('Patient does not belong to this nutritionist', 403);
  }
  
  return patient;
}

// Configure multer for file uploads
const uploadDir = process.env.UPLOAD_DIR || './uploads/comidas';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '5242880'), // 5MB default
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

// Configure multer for audio uploads (memory storage, no need to save files)
const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB for audio files
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /webm|mp3|wav|ogg|m4a/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = /audio\//.test(file.mimetype);
    
    if ((mimetype || extname) && allowedTypes.test(path.extname(file.originalname).toLowerCase())) {
      return cb(null, true);
    } else {
      cb(new Error('Only audio files are allowed (webm, mp3, wav, ogg, m4a)'));
    }
  },
});


// POST /api/v1/patients
router.post('/', authenticate, requireRole('PATIENT'), async (req: AuthRequest, res: Response, next) => {
  try {
    const validated = createPatientSchema.parse(req.body);
    const userId = req.user!.userId;
    
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { patient: true },
    });
    
    if (!user) {
      return next(new AppError('User not found', 404));
    }
    
    if (user.patient) {
      return next(new AppError('Patient profile already exists', 400));
    }
    
    const patient = await prisma.patient.create({
      data: {
        userId,
        name: validated.name,
        age: validated.age,
        gender: validated.gender,
        height: validated.height,
        initialWeight: validated.initialWeight,
        nutritionistId: null,
      },
    });
    
    res.status(201).json({
      id: patient.id,
      userId: patient.userId,
      name: patient.name,
      age: patient.age,
      gender: patient.gender,
      height: Number(patient.height),
      initialWeight: Number(patient.initialWeight),
      nutritionistId: patient.nutritionistId,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return next(new AppError('Validation failed', 400));
    }
    next(error);
  }
});

// POST /api/v1/patients/me/link-nutritionist
router.post('/me/link-nutritionist', authenticate, requireRole('PATIENT'), async (req: AuthRequest, res: Response, next) => {
  try {
    const validated = linkNutritionistSchema.parse(req.body);
    const patient = await getPatientFromUser(req.user!.userId);
    
    if (patient.nutritionistId) {
      return next(new AppError('Patient is already linked to a nutritionist', 400));
    }
    
    if (!validateNutritionistCodeFormat(validated.code)) {
      return next(new AppError('Invalid nutritionist code format', 400));
    }
    
    const nutritionist = await prisma.nutritionist.findUnique({
      where: { code: validated.code },
    });
    
    if (!nutritionist) {
      return next(new AppError('Código no encontrado. Verifica el código e intenta nuevamente.', 404));
    }
    
    const updatedPatient = await prisma.patient.update({
      where: { id: patient.id },
      data: { nutritionistId: nutritionist.id },
    });
    
    res.json({
      id: updatedPatient.id,
      userId: updatedPatient.userId,
      name: updatedPatient.name,
      age: updatedPatient.age,
      gender: updatedPatient.gender,
      height: Number(updatedPatient.height),
      initialWeight: Number(updatedPatient.initialWeight),
      nutritionistId: updatedPatient.nutritionistId,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return next(new AppError('Invalid code format', 400));
    }
    next(error);
  }
});

// GET /api/v1/patients/me/dashboard
router.get('/me/dashboard', authenticate, requireRole('PATIENT'), async (req: AuthRequest, res: Response, next) => {
  try {
    const patient = await getPatientFromUser(req.user!.userId);
    
    const [weightRecords, calorieEntries, physicalActivities, recommendations] = await Promise.all([
      prisma.weightRecord.findMany({
        where: { patientId: patient.id },
        orderBy: { date: 'asc' },
      }),
      prisma.calorieEntry.findMany({
        where: { patientId: patient.id },
      }),
      prisma.physicalActivity.findMany({
        where: { patientId: patient.id },
      }),
      prisma.recommendation.findMany({
        where: { patientId: patient.id },
        orderBy: [
          { date: 'desc' },
          { createdAt: 'desc' },
        ],
      }),
    ]);
    
    // Sort recommendations: NUTRITIONIST before AI if same date
    recommendations.sort((a, b) => {
      if (a.date.getTime() === b.date.getTime()) {
        if (a.type === 'NUTRITIONIST' && b.type === 'AI') return -1;
        if (a.type === 'AI' && b.type === 'NUTRITIONIST') return 1;
        return b.createdAt.getTime() - a.createdAt.getTime();
      }
      return 0;
    });
    
    res.json({
      patient: {
        id: patient.id,
        name: patient.name,
        age: patient.age,
        gender: patient.gender,
        height: Number(patient.height),
        initialWeight: Number(patient.initialWeight),
      },
      weightRecords: weightRecords.map(wr => ({
        id: wr.id,
        date: wr.date.toISOString().split('T')[0],
        weight: Number(wr.weight),
        height: wr.height ? Number(wr.height) : null,
        createdAt: wr.createdAt.toISOString(),
      })),
      calorieEntries: calorieEntries.map(ce => ({
        id: ce.id,
        date: ce.date.toISOString().split('T')[0],
        calories: ce.calories,
        source: ce.source,
      })),
      physicalActivities: physicalActivities.map(pa => ({
        id: pa.id,
        date: pa.date.toISOString().split('T')[0],
        description: pa.description,
        estimatedCalories: pa.estimatedCalories,
      })),
      recommendations: recommendations.map(rec => ({
        id: rec.id,
        date: rec.date.toISOString(),
        title: rec.title,
        content: rec.content,
        type: rec.type,
        read: rec.read,
      })),
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/patients/me/weight-records
// Upsert endpoint: creates a new record or updates existing one for the same date
// Business rule: Only one weight record per day per patient
router.post('/me/weight-records', authenticate, requireRole('PATIENT'), async (req: AuthRequest, res: Response, next) => {
  try {
    const validated = createWeightRecordSchema.parse(req.body);
    const patient = await getPatientFromUser(req.user!.userId);
    
    const recordDate = validated.date ? parseLocalDate(validated.date) : getTodayUTC();
    // parseLocalDate already returns UTC midnight, no need to setHours
    
    // Check if date is in the future
    const today = getTodayUTC();
    if (recordDate > today) {
      return next(new AppError('Future dates are not allowed', 400));
    }
    
    // Check if record already exists for this date
    const existing = await prisma.weightRecord.findUnique({
      where: {
        patientId_date: {
          patientId: patient.id,
          date: recordDate,
        },
      },
    });
    
    let weightRecord;
    let isUpdate = false;
    
    if (existing) {
      // Update existing record
      isUpdate = true;
      weightRecord = await prisma.weightRecord.update({
        where: {
          id: existing.id,
        },
        data: {
          weight: validated.weight,
          height: validated.height !== undefined ? validated.height : existing.height,
        },
      });
    } else {
      // Create new record
      weightRecord = await prisma.weightRecord.create({
        data: {
          patientId: patient.id,
          date: recordDate,
          weight: validated.weight,
          height: validated.height || null,
        },
      });
    }
    
    // Return 200 for both create and update (upsert behavior)
    res.status(200).json({
      id: weightRecord.id,
      patientId: weightRecord.patientId,
      date: weightRecord.date.toISOString().split('T')[0],
      weight: Number(weightRecord.weight),
      height: weightRecord.height ? Number(weightRecord.height) : undefined,
      createdAt: weightRecord.createdAt.toISOString(),
      updated: isUpdate,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return next(new AppError('Validation failed', 400));
    }
    if (error.code === 'P2002') {
      // This should not happen with upsert logic, but handle it gracefully
      return next(new AppError('Weight record already exists for this date', 400));
    }
    next(error);
  }
});

// POST /api/v1/patients/me/physical-activities
router.post('/me/physical-activities', authenticate, requireRole('PATIENT'), async (req: AuthRequest, res: Response, next) => {
  try {
    const validated = createPhysicalActivitySchema.parse(req.body);
    const patient = await getPatientFromUser(req.user!.userId);
    
    const activityDate = validated.date ? parseLocalDate(validated.date) : getTodayUTC();
    // parseLocalDate already returns UTC midnight, no need to setHours
    
    // Validate date range (not future and not more than 1 week ago)
    if (!isValidDateRange(activityDate)) {
      return next(new AppError('Date must be within the last week and not in the future', 400));
    }
    
    let estimatedCalories = validated.estimatedCalories || 0;
    let aiEstimated = false;
    let questions: string[] | undefined;
    
    // If calories not provided or 0, estimate with AI
    if (!validated.estimatedCalories || validated.estimatedCalories === 0) {
      try {
        // Get patient data for more accurate estimation
        const weightRecords = await prisma.weightRecord.findMany({
          where: { patientId: patient.id },
          orderBy: { date: 'desc' },
          take: 1,
        });
        
        const latestWeight = weightRecords.length > 0 ? Number(weightRecords[0].weight) : Number(patient.initialWeight);
        const latestHeight = weightRecords.length > 0 && weightRecords[0].height 
          ? Number(weightRecords[0].height) 
          : Number(patient.height);
        
        const patientData = {
          weight: latestWeight,
          height: latestHeight,
          age: patient.age,
          gender: patient.gender,
        };
        
        const estimationResult = await estimateCaloriesBurned(
          validated.description.trim(),
          patientData
        );
        
        estimatedCalories = estimationResult.calories;
        aiEstimated = true;
        questions = estimationResult.questions;
      } catch (aiError: any) {
        // If AI estimation fails, log error but continue with 0 calories
        // Frontend can handle this case
        console.error('Error estimating calories with AI:', aiError);
        // Don't throw error, just use 0 calories
      }
    }
    
    const physicalActivity = await prisma.physicalActivity.create({
      data: {
        patientId: patient.id,
        date: activityDate,
        description: validated.description.trim(),
        estimatedCalories: estimatedCalories,
      },
    });
    
    res.status(201).json({
      id: physicalActivity.id,
      patientId: physicalActivity.patientId,
      date: physicalActivity.date.toISOString().split('T')[0],
      description: physicalActivity.description,
      estimatedCalories: physicalActivity.estimatedCalories,
      aiEstimated: aiEstimated,
      questions: questions,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return next(new AppError('Validation failed', 400));
    }
    if (error.message?.includes('OpenAI API key')) {
      return next(new AppError('Calories estimation service is not configured', 503));
    }
    next(error);
  }
});

// POST /api/v1/patients/me/meal-photos
router.post('/me/meal-photos', authenticate, requireRole('PATIENT'), upload.array('files'), async (req: AuthRequest, res: Response, next) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return next(new AppError('No files provided', 400));
    }
    
    const patient = await getPatientFromUser(req.user!.userId);
    const photoDate = req.body.date ? parseLocalDate(req.body.date) : getTodayUTC();
    // parseLocalDate already returns UTC midnight, no need to setHours
    
    // Validate date range (not future and not more than 1 week ago)
    if (!isValidDateRange(photoDate)) {
      return next(new AppError('Date must be within the last week and not in the future', 400));
    }
    
    // Parse descriptions array from FormData
    // FormData sends arrays as comma-separated strings or multiple fields
    let descriptions: (string | undefined)[] = [];
    if (req.body.descriptions) {
      // Handle both array and comma-separated string
      if (Array.isArray(req.body.descriptions)) {
        descriptions = req.body.descriptions.map((d: string) => d?.trim() || undefined);
      } else if (typeof req.body.descriptions === 'string') {
        descriptions = req.body.descriptions.split(',').map((d: string) => d?.trim() || undefined);
      }
    }
    
    // Ensure descriptions array matches files array length
    while (descriptions.length < files.length) {
      descriptions.push(undefined);
    }
    
    // Validate description length (max 500 characters)
    for (const desc of descriptions) {
      if (desc && desc.length > 500) {
        return next(new AppError('Description must be 500 characters or less', 400));
      }
    }
    
    const photos = await Promise.all(
      files.map((file, index) => 
        prisma.mealPhoto.create({
          data: {
            patientId: patient.id,
            date: photoDate,
            url: `/uploads/comidas/${file.filename}`,
            filename: file.originalname,
            description: descriptions[index] || null,
          },
        })
      )
    );
    
    res.status(201).json({
      photos: photos.map(photo => ({
        id: photo.id,
        patientId: photo.patientId,
        date: photo.date.toISOString().split('T')[0],
        url: photo.url,
        filename: photo.filename,
        description: photo.description || undefined,
      })),
    });
  } catch (error: any) {
    if (error.name === 'ZodError' || error.message === 'Only image files are allowed') {
      return next(new AppError(error.message || 'Validation failed', 400));
    }
    next(error);
  }
});

// GET /api/v1/patients/me/recommendations
router.get('/me/recommendations', authenticate, requireRole('PATIENT'), async (req: AuthRequest, res: Response, next) => {
  try {
    const patient = await getPatientFromUser(req.user!.userId);
    const query = recommendationsQuerySchema.parse(req.query);
    
    const where: any = { patientId: patient.id };
    if (query.type && query.type !== 'ALL') {
      where.type = query.type;
    }
    
    const recommendations = await prisma.recommendation.findMany({
      where,
      orderBy: [
        { date: 'desc' },
        { createdAt: 'desc' },
      ],
    });
    
    // Sort: NUTRITIONIST before AI if same date
    recommendations.sort((a, b) => {
      if (a.date.getTime() === b.date.getTime()) {
        if (a.type === 'NUTRITIONIST' && b.type === 'AI') return -1;
        if (a.type === 'AI' && b.type === 'NUTRITIONIST') return 1;
        return b.createdAt.getTime() - a.createdAt.getTime();
      }
      return 0;
    });
    
    res.json({
      recommendations: recommendations.map(rec => ({
        id: rec.id,
        patientId: rec.patientId,
        date: rec.date.toISOString(),
        title: rec.title,
        content: rec.content,
        type: rec.type,
        read: rec.read,
      })),
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/patients/me/recommendations/:recommendationId/read
router.patch('/me/recommendations/:recommendationId/read', authenticate, requireRole('PATIENT'), async (req: AuthRequest, res: Response, next) => {
  try {
    const patient = await getPatientFromUser(req.user!.userId);
    const recommendationId = req.params.recommendationId;
    
    const recommendation = await prisma.recommendation.findUnique({
      where: { id: recommendationId },
    });
    
    if (!recommendation) {
      return next(new AppError('Recommendation not found', 404));
    }
    
    if (recommendation.patientId !== patient.id) {
      return next(new AppError('Recommendation does not belong to this patient', 403));
    }
    
    const updated = await prisma.recommendation.update({
      where: { id: recommendationId },
      data: { read: true },
    });
    
    res.json({
      id: updated.id,
      patientId: updated.patientId,
      date: updated.date.toISOString(),
      title: updated.title,
      content: updated.content,
      type: updated.type,
      read: updated.read,
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/patients/:patientId/calorie-entries (Nutritionist only)
// Creates a new calorie entry (allows multiple entries per day)
router.put('/:patientId/calorie-entries', authenticate, requireRole('NUTRITIONIST'), async (req: AuthRequest, res: Response, next) => {
  try {
    const validated = createCalorieEntrySchema.parse(req.body);
    const patientId = req.params.patientId;
    
    const nutritionist = await getNutritionistFromUser(req.user!.userId);
    await verifyPatientBelongsToNutritionist(patientId, nutritionist.id);
    
    const entryDate = parseLocalDate(validated.date);
    // parseLocalDate already returns UTC midnight, no need to setHours
    
    // Validate date range (not future and not more than 1 week ago)
    if (!isValidDateRange(entryDate)) {
      return next(new AppError('Date must be within the last week and not in the future', 400));
    }
    
    // Always create a new entry (no upsert)
    const calorieEntry = await prisma.calorieEntry.create({
      data: {
        patientId,
        date: entryDate,
        calories: validated.calories,
        source: 'NUTRITIONIST',
      },
    });
    
    res.status(201).json({
      id: calorieEntry.id,
      patientId: calorieEntry.patientId,
      date: calorieEntry.date.toISOString().split('T')[0],
      calories: calorieEntry.calories,
      source: calorieEntry.source,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return next(new AppError('Validation failed', 400));
    }
    next(error);
  }
});

// GET /api/v1/patients/:patientId (Nutritionist only)
router.get('/:patientId', authenticate, requireRole('NUTRITIONIST'), async (req: AuthRequest, res: Response, next) => {
  try {
    const patientId = req.params.patientId;
    const nutritionist = await getNutritionistFromUser(req.user!.userId);
    
    await verifyPatientBelongsToNutritionist(patientId, nutritionist.id);
    
    const [patient, weightRecords, calorieEntries, physicalActivities, mealPhotos, recommendations] = await Promise.all([
      prisma.patient.findUnique({
        where: { id: patientId },
      }),
      prisma.weightRecord.findMany({
        where: { patientId },
        orderBy: { date: 'asc' },
      }),
      prisma.calorieEntry.findMany({
        where: { patientId },
      }),
      prisma.physicalActivity.findMany({
        where: { patientId },
      }),
      prisma.mealPhoto.findMany({
        where: { patientId },
        include: { calorieEntry: true },
        orderBy: { date: 'desc' },
      }),
      prisma.recommendation.findMany({
        where: { patientId },
        orderBy: [
          { date: 'desc' },
          { createdAt: 'desc' },
        ],
      }),
    ]);
    
    if (!patient) {
      return next(new AppError('Patient not found', 404));
    }
    
    recommendations.sort((a, b) => {
      if (a.date.getTime() === b.date.getTime()) {
        if (a.type === 'NUTRITIONIST' && b.type === 'AI') return -1;
        if (a.type === 'AI' && b.type === 'NUTRITIONIST') return 1;
        return b.createdAt.getTime() - a.createdAt.getTime();
      }
      return 0;
    });
    
    res.json({
      patient: {
        id: patient.id,
        name: patient.name,
        age: patient.age,
        gender: patient.gender,
        height: Number(patient.height),
        initialWeight: Number(patient.initialWeight),
      },
      weightRecords: weightRecords.map(wr => ({
        id: wr.id,
        date: wr.date.toISOString().split('T')[0],
        weight: Number(wr.weight),
        height: wr.height ? Number(wr.height) : null,
        createdAt: wr.createdAt.toISOString(),
      })),
      calorieEntries: calorieEntries.map(ce => ({
        id: ce.id,
        date: ce.date.toISOString().split('T')[0],
        calories: ce.calories,
        source: ce.source,
      })),
      physicalActivities: physicalActivities.map(pa => ({
        id: pa.id,
        date: pa.date.toISOString().split('T')[0],
        description: pa.description,
        estimatedCalories: pa.estimatedCalories,
      })),
      mealPhotos: mealPhotos.map(mp => ({
        id: mp.id,
        date: mp.date.toISOString().split('T')[0],
        url: mp.url,
        filename: mp.filename,
        description: mp.description || undefined,
        calories: mp.calorieEntry?.calories ?? undefined,
      })),
      recommendations: recommendations.map(rec => ({
        id: rec.id,
        date: rec.date.toISOString(),
        title: rec.title,
        content: rec.content,
        type: rec.type,
        read: rec.read,
      })),
    });
  } catch (error: any) {
    next(error);
  }
});

// POST /api/v1/patients/:patientId/recommendations (Nutritionist only)
router.post('/:patientId/recommendations', authenticate, requireRole('NUTRITIONIST'), async (req: AuthRequest, res: Response, next) => {
  try {
    const validated = createRecommendationSchema.parse(req.body);
    const patientId = req.params.patientId;
    const nutritionist = await getNutritionistFromUser(req.user!.userId);
    
    await verifyPatientBelongsToNutritionist(patientId, nutritionist.id);
    
    // Normalize date to UTC midnight to avoid timezone issues
    const recommendationDate = getTodayUTC();
    
    const recommendation = await prisma.recommendation.create({
      data: {
        patientId,
        date: recommendationDate,
        title: validated.title,
        content: validated.content,
        type: 'NUTRITIONIST',
        read: false,
      },
    });
    
    res.status(201).json({
      id: recommendation.id,
      patientId: recommendation.patientId,
      date: recommendation.date.toISOString(),
      title: recommendation.title,
      content: recommendation.content,
      type: recommendation.type,
      read: recommendation.read,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return next(new AppError('Validation failed', 400));
    }
    next(error);
  }
});

// PATCH /api/v1/patients/:patientId/meal-photos/:photoId/calories (Nutritionist only)
router.patch('/:patientId/meal-photos/:photoId/calories', authenticate, requireRole('NUTRITIONIST'), async (req: AuthRequest, res: Response, next) => {
  try {
    const validated = updateMealPhotoCaloriesSchema.parse(req.body);
    const { patientId, photoId } = req.params;
    
    const nutritionist = await getNutritionistFromUser(req.user!.userId);
    await verifyPatientBelongsToNutritionist(patientId, nutritionist.id);
    
    // Verify meal photo exists and belongs to patient
    const mealPhoto = await prisma.mealPhoto.findUnique({
      where: { id: photoId },
    });
    
    if (!mealPhoto) {
      return next(new AppError('Meal photo not found', 404));
    }
    
    if (mealPhoto.patientId !== patientId) {
      return next(new AppError('Meal photo does not belong to this patient', 403));
    }
    
    // Create or update CalorieEntry associated with this meal photo
    let calorieEntry = await prisma.calorieEntry.findUnique({
      where: { mealPhotoId: photoId },
    });
    
    if (calorieEntry) {
      // Update existing CalorieEntry
      calorieEntry = await prisma.calorieEntry.update({
        where: { id: calorieEntry.id },
        data: { calories: validated.calories },
      });
    } else {
      // Create new CalorieEntry
      calorieEntry = await prisma.calorieEntry.create({
        data: {
          patientId,
          date: mealPhoto.date,
          calories: validated.calories,
          source: 'NUTRITIONIST',
          mealPhotoId: photoId,
        },
      });
    }
    
    res.json({
      id: mealPhoto.id,
      calories: calorieEntry.calories,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return next(new AppError('Validation failed', 400));
    }
    next(error);
  }
});

// PATCH /api/v1/patients/:patientId/physical-activities/:activityId/calories (Nutritionist only)
router.patch('/:patientId/physical-activities/:activityId/calories', authenticate, requireRole('NUTRITIONIST'), async (req: AuthRequest, res: Response, next) => {
  try {
    const validated = updatePhysicalActivityCaloriesSchema.parse(req.body);
    const { patientId, activityId } = req.params;
    
    const nutritionist = await getNutritionistFromUser(req.user!.userId);
    await verifyPatientBelongsToNutritionist(patientId, nutritionist.id);
    
    // Verify physical activity exists and belongs to patient
    const activity = await prisma.physicalActivity.findUnique({
      where: { id: activityId },
    });
    
    if (!activity) {
      return next(new AppError('Physical activity not found', 404));
    }
    
    if (activity.patientId !== patientId) {
      return next(new AppError('Physical activity does not belong to this patient', 403));
    }
    
    // Update estimated calories
    const updated = await prisma.physicalActivity.update({
      where: { id: activityId },
      data: { estimatedCalories: validated.estimatedCalories },
    });
    
    res.json({
      id: updated.id,
      estimatedCalories: updated.estimatedCalories,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return next(new AppError('Validation failed', 400));
    }
    next(error);
  }
});

// POST /api/v1/patients/me/transcribe-audio
router.post('/me/transcribe-audio', authenticate, requireRole('PATIENT'), audioUpload.single('audio'), async (req: AuthRequest, res: Response, next) => {
  try {
    const file = req.file;
    if (!file) {
      return next(new AppError('Audio file is required', 400));
    }

    // Validate file
    const allowedExtensions = ['.webm', '.mp3', '.wav', '.ogg', '.m4a'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      return next(new AppError('Invalid audio format. Supported formats: webm, mp3, wav, ogg, m4a', 400));
    }

    // Transcribe audio
    const transcription = await transcribeAudio(file.buffer, file.originalname);

    res.json({
      transcription,
    });
  } catch (error: any) {
    if (error.message?.includes('OpenAI API key')) {
      return next(new AppError('Voice transcription service is not configured', 503));
    }
    next(error);
  }
});

// POST /api/v1/patients/me/synthesize-description
router.post('/me/synthesize-description', authenticate, requireRole('PATIENT'), async (req: AuthRequest, res: Response, next) => {
  try {
    const validated = synthesizeDescriptionSchema.parse(req.body);
    
    const result = await synthesizeDescription(validated.transcription, validated.context);

    res.json({
      description: result.description,
      questions: result.questions,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return next(new AppError('Validation failed', 400));
    }
    if (error.message?.includes('OpenAI API key')) {
      return next(new AppError('Voice synthesis service is not configured', 503));
    }
    next(error);
  }
});

// POST /api/v1/patients/me/edit-description
router.post('/me/edit-description', authenticate, requireRole('PATIENT'), async (req: AuthRequest, res: Response, next) => {
  try {
    const validated = editDescriptionSchema.parse(req.body);
    
    const editedDescription = await editDescription(
      validated.description,
      validated.command,
      validated.context
    );

    res.json({
      description: editedDescription,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return next(new AppError('Validation failed: ' + error.errors.map((e: any) => e.message).join(', '), 400));
    }
    if (error.message?.includes('OpenAI API key')) {
      return next(new AppError('Voice editing service is not configured', 503));
    }
    next(error);
  }
});

// GET /api/v1/patients/:patientId/meal-photos/:photoId/nutrition-table
router.get('/:patientId/meal-photos/:photoId/nutrition-table', authenticate, requireRole('NUTRITIONIST'), async (req: AuthRequest, res: Response, next) => {
  try {
    const { patientId, photoId } = req.params;
    
    // Verify nutritionist has access to this patient
    const nutritionist = await getNutritionistFromUser(req.user!.userId);
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
    });
    
    if (!patient) {
      return next(new AppError('Patient not found', 404));
    }
    
    if (patient.nutritionistId !== nutritionist.id) {
      return next(new AppError('Access denied. Patient does not belong to this nutritionist', 403));
    }
    
    // Get meal photo with description
    const mealPhoto = await prisma.mealPhoto.findUnique({
      where: { id: photoId },
    });
    
    if (!mealPhoto) {
      return next(new AppError('Meal photo not found', 404));
    }
    
    if (mealPhoto.patientId !== patientId) {
      return next(new AppError('Meal photo does not belong to this patient', 403));
    }
    
    if (!mealPhoto.description) {
      return next(new AppError('Meal photo does not have a description', 400));
    }
    
    // Generate nutrition table
    const nutritionTable = await generateNutritionTable(mealPhoto.description);
    
    res.json(nutritionTable);
  } catch (error: any) {
    if (error.message?.includes('OpenAI API key')) {
      return next(new AppError('Nutrition table generation service is not configured', 503));
    }
    next(error);
  }
});

export default router;

