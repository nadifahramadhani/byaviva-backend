// src/model/user.model.ts
import { User } from '@prisma/client';

export interface RegisterUserRequest {
  name: string;
  email: string;
  password: string;
  phone?: string;
  // ignore role/provider/providerId if sent by client (handled by backend)
}

export interface LoginUserRequest {
  email: string;
  password: string;
}

export interface UpdateUserRequest {
  name?: string;
  phone?: string;
  password?: string; // only for local users
}

export interface UserResponse {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  provider: string;
  token?: string;
  providerId?: string | null;
  createdAt?: Date;
}

export function toUserResponse(user: User, token?: string): UserResponse {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone ?? null,
    role: user.role,
    provider: user.provider,
    providerId: user.providerId ?? null,
    token,
    createdAt: user.createdAt,
  };
}
