import { Router, Response } from 'express';
import prisma from '../utils/prisma';
import { roleUpdateSchema } from '../utils/validators';
import { AppError } from '../middleware/error.middleware';
import { authenticate, AuthRequest } from '../middleware/auth.middleware';
import { generateUniqueNutritionistCode } from '../utils/nutritionist-code';

const router = Router();

// PATCH /api/v1/users/me/role
router.patch('/me/role', authenticate, async (req: AuthRequest, res: Response, next) => {
  try {
    const validated = roleUpdateSchema.parse(req.body);
    const userId = req.user!.userId;
    
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        nutritionist: true,
      },
    });
    
    if (!user) {
      return next(new AppError('User not found', 404));
    }
    
    if (user.role !== null) {
      return next(new AppError('User already has a role assigned', 400));
    }
    
    let nutritionistData = null;
    
    if (validated.role === 'NUTRITIONIST') {
      const code = await generateUniqueNutritionistCode();
      const nutritionist = await prisma.nutritionist.create({
        data: {
          userId,
          code,
        },
      });
      nutritionistData = {
        id: nutritionist.id,
        code: nutritionist.code,
      };
    }
    
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { role: validated.role },
      include: {
        nutritionist: true,
      },
    });
    
    const response: any = {
      id: updatedUser.id,
      email: updatedUser.email,
      role: updatedUser.role,
      patientData: null,
      nutritionistData,
    };
    
    res.json(response);
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return next(new AppError('Invalid role. Must be PATIENT or NUTRITIONIST', 400));
    }
    next(error);
  }
});

export default router;

