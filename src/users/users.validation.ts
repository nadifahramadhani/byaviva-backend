import { z } from 'zod';

export const CreateUserValidation = z.object({
  name: z.string().min(3),
  email: z.string().email(),
  phone: z.string().optional(),

  // password optional (untuk Google)
  password: z.string().min(6).optional(),

  // provider local/google
  provider: z.enum(['local', 'google']).default('local'),
  providerId: z.string().optional(),

  role: z.enum(['user', 'admin']).default('user'),
});

export const UpdateUserValidation = z.object({
  name: z.string().min(3).optional(),
  phone: z.string().optional(),
  role: z.enum(['user', 'admin']).optional(),
});
