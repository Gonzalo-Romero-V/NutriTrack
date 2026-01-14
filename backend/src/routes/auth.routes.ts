import { Router, Response } from 'express';
import prisma from '../utils/prisma';
import { generateToken } from '../utils/jwt';
import { googleAuthRequestSchema, googleCallbackSchema } from '../utils/validators';
import { AppError } from '../middleware/error.middleware';
import { authenticate, AuthRequest } from '../middleware/auth.middleware';

const router = Router();

// POST /api/v1/auth/google/callback
router.post('/google/callback', async (req, res: Response, next) => {
  try {
    const validated = googleCallbackSchema.parse(req.body);
    const code = validated.code;

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/auth/callback/google';

    if (!clientId || !clientSecret) {
      return next(new AppError('Google OAuth not configured', 500));
    }

    // Exchange authorization code for access token
    const tokenParams: Record<string, string> = {
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    };

    // Add code_verifier if provided (PKCE)
    if (validated.code_verifier) {
      tokenParams.code_verifier = validated.code_verifier;
    }

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams(tokenParams),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json().catch(() => ({}));
      return next(new AppError(
        errorData.error_description || 'Failed to exchange authorization code',
        400
      ));
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    if (!accessToken) {
      return next(new AppError('No access token received from Google', 400));
    }

    // Get user info from Google
    const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!userInfoResponse.ok) {
      return next(new AppError('Failed to get user info from Google', 400));
    }

    const userInfo = await userInfoResponse.json();
    const email = userInfo.email;
    const name = userInfo.name || userInfo.given_name || null;

    if (!email) {
      return next(new AppError('No email received from Google', 400));
    }

    // Find or create user
    let user = await prisma.user.findUnique({
      where: { email },
      include: {
        patient: {
          include: {
            nutritionist: true,
          },
        },
        nutritionist: true,
      },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name,
          role: null,
        },
        include: {
          patient: {
            include: {
              nutritionist: true,
            },
          },
          nutritionist: true,
        },
      });
    } else if (name && user.name !== name) {
      // Update name if it changed
      user = await prisma.user.update({
        where: { id: user.id },
        data: { name },
        include: {
          patient: {
            include: {
              nutritionist: true,
            },
          },
          nutritionist: true,
        },
      });
    }

    // Generate token
    const token = generateToken({
      userId: user.id,
      email: user.email,
    });

    // Build response
    const response: any = {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name || undefined,
        role: user.role,
        patientData: null,
        nutritionistData: null,
      },
    };

    if (user.patient) {
      response.user.patientData = {
        id: user.patient.id,
        name: user.patient.name,
        age: user.patient.age,
        gender: user.patient.gender,
        height: Number(user.patient.height),
        initialWeight: Number(user.patient.initialWeight),
        nutritionistId: user.patient.nutritionistId,
        nutritionistCode: user.patient.nutritionist?.code || null,
      };
    }

    if (user.nutritionist) {
      response.user.nutritionistData = {
        id: user.nutritionist.id,
        code: user.nutritionist.code,
      };
    }

    res.json(response);
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return next(new AppError('Invalid authorization code', 400));
    }
    next(error);
  }
});

// POST /api/v1/auth/google
router.post('/google', async (req, res: Response, next) => {
  try {
    const validated = googleAuthRequestSchema.parse(req.body);
    
    // Find or create user
    let user = await prisma.user.findUnique({
      where: { email: validated.email },
      include: {
        patient: {
          include: {
            nutritionist: true,
          },
        },
        nutritionist: true,
      },
    });
    
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: validated.email,
          name: validated.name || null,
          role: null,
        },
        include: {
          patient: {
            include: {
              nutritionist: true,
            },
          },
          nutritionist: true,
        },
      });
    }
    
    // Generate token
    const token = generateToken({
      userId: user.id,
      email: user.email,
    });
    
    // Build response
    const response: any = {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name || undefined,
        role: user.role,
        patientData: null,
        nutritionistData: null,
      },
    };
    
    if (user.patient) {
      response.user.patientData = {
        id: user.patient.id,
        name: user.patient.name,
        age: user.patient.age,
        gender: user.patient.gender,
        height: Number(user.patient.height),
        initialWeight: Number(user.patient.initialWeight),
        nutritionistId: user.patient.nutritionistId,
        nutritionistCode: user.patient.nutritionist?.code || null,
      };
    }
    
    if (user.nutritionist) {
      response.user.nutritionistData = {
        id: user.nutritionist.id,
        code: user.nutritionist.code,
      };
    }
    
    res.json(response);
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return next(new AppError('Invalid email format', 400));
    }
    next(error);
  }
});

// GET /api/v1/auth/me
router.get('/me', authenticate, async (req: AuthRequest, res: Response, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: {
        patient: {
          include: {
            nutritionist: true,
          },
        },
        nutritionist: true,
      },
    });
    
    if (!user) {
      return next(new AppError('User not found', 404));
    }
    
    const response: any = {
      id: user.id,
      email: user.email,
      name: user.name || undefined,
      role: user.role,
      patientData: null,
      nutritionistData: null,
    };
    
    if (user.patient) {
      response.patientData = {
        id: user.patient.id,
        name: user.patient.name,
        age: user.patient.age,
        gender: user.patient.gender,
        height: Number(user.patient.height),
        initialWeight: Number(user.patient.initialWeight),
        nutritionistId: user.patient.nutritionistId,
        nutritionistCode: user.patient.nutritionist?.code || null,
      };
    }
    
    if (user.nutritionist) {
      response.nutritionistData = {
        id: user.nutritionist.id,
        code: user.nutritionist.code,
      };
    }
    
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/auth/logout
router.post('/logout', authenticate, async (req: AuthRequest, res: Response) => {
  // In MVP, logout is handled client-side by removing token
  // If implementing token blacklist, add logic here
  res.json({ message: 'Sesión cerrada correctamente' });
});

export default router;

