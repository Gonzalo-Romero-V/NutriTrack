import { Router } from 'express';
import authRoutes from './auth.routes';
import usersRoutes from './users.routes';
import patientsRoutes from './patients.routes';
import nutritionistsRoutes from './nutritionists.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/patients', patientsRoutes);
router.use('/nutritionists', nutritionistsRoutes);

export default router;

