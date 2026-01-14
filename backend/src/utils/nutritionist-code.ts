import prisma from './prisma';

const CODE_PREFIX = 'NTR-';
const CODE_LENGTH = 6;

function generateRandomCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${CODE_PREFIX}${code}`;
}

export async function generateUniqueNutritionistCode(): Promise<string> {
  let code: string;
  let exists = true;
  
  while (exists) {
    code = generateRandomCode();
    const existing = await prisma.nutritionist.findUnique({
      where: { code },
    });
    exists = !!existing;
  }
  
  return code!;
}

export function validateNutritionistCodeFormat(code: string): boolean {
  const regex = /^NTR-[A-Z0-9]{6}$/;
  return regex.test(code);
}

