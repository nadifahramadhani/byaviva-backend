import { z } from 'zod';

export const RegisterValidation = z.object({
  name: z.string().min(3),
  email: z.string().email(),
  password: z.string().min(6),
  phone: z.string().optional(),
});

export const LoginValidation = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const GoogleLoginValidation = z.object({
  token: z.string().min(10),
});
