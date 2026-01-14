import { Router, Response } from 'express';
import prisma from '../utils/prisma';
import { AppError } from '../middleware/error.middleware';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.middleware';
import { getTodayUTC } from '../utils/date-helpers';

const router = Router();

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

// GET /api/v1/nutritionists/me/patients
router.get('/me/patients', authenticate, requireRole('NUTRITIONIST'), async (req: AuthRequest, res: Response, next) => {
  try {
    const nutritionist = await getNutritionistFromUser(req.user!.userId);
    
    const patients = await prisma.patient.findMany({
      where: { nutritionistId: nutritionist.id },
      include: {
        weightRecords: {
          orderBy: { date: 'desc' },
          take: 1,
        },
        physicalActivities: {
          orderBy: { date: 'desc' },
          take: 1,
        },
      },
    });
    
    // Create today and tomorrow at UTC midnight for consistent date comparison
    const today = getTodayUTC();
    const tomorrow = new Date(today);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    
    const patientsWithMetrics = await Promise.all(
      patients.map(async (patient) => {
        // Get current weight (last weight record or initial weight)
        const lastWeightRecord = patient.weightRecords[0];
        const currentWeight = lastWeightRecord 
          ? Number(lastWeightRecord.weight) 
          : Number(patient.initialWeight);
        
        // Calculate BMI
        const heightInMeters = Number(patient.height) / 100;
        const currentBMI = currentWeight / (heightInMeters * heightInMeters);
        
        // Get today's calorie entries (now includes calories from meal photos)
        const calorieEntriesToday = await prisma.calorieEntry.findMany({
          where: {
            patientId: patient.id,
            date: {
              gte: today,
              lt: tomorrow,
            },
          },
        });
        
        // Get today's physical activities
        const physicalActivitiesToday = await prisma.physicalActivity.findMany({
          where: {
            patientId: patient.id,
            date: {
              gte: today,
              lt: tomorrow,
            },
          },
        });
        
        // Calculate today's calorie balance - using only CalorieEntry
        const caloriesConsumed = calorieEntriesToday.reduce((sum, ce) => sum + ce.calories, 0);
        const caloriesBurned = physicalActivitiesToday.reduce((sum, pa) => sum + pa.estimatedCalories, 0);
        const todayCalorieBalance = caloriesConsumed - caloriesBurned;
        
        // Get last activity date
        const lastActivity = patient.physicalActivities[0];
        const lastActivityDate = lastActivity ? lastActivity.date.toISOString().split('T')[0] : null;
        
        return {
          id: patient.id,
          name: patient.name,
          age: patient.age,
          gender: patient.gender,
          height: Number(patient.height),
          initialWeight: Number(patient.initialWeight),
          currentWeight,
          currentBMI: Math.round(currentBMI * 100) / 100,
          todayCalorieBalance,
          lastActivityDate,
        };
      })
    );
    
    res.json({ patients: patientsWithMetrics });
  } catch (error) {
    next(error);
  }
});


export default router;

