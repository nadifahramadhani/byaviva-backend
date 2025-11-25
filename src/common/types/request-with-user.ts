import { Request } from 'express';

export interface RequestWithUser extends Request {
  user: {
    id: string; // UUID
    role: string;
    email: string;
    name: string;
  };
}
