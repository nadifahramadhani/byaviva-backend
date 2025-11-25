import {
  Injectable,
  NestMiddleware,
  UnauthorizedException,
} from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { PrismaService } from './prisma.service';

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  constructor(private prisma: PrismaService) {}

  async use(req: Request & { user?: any }, res: Response, next: NextFunction) {
    const header = req.headers['authorization'];

    // Jika tidak ada auth header → lanjut tanpa user
    if (!header || typeof header !== 'string') {
      return next();
    }

    const token = header.replace(/^Bearer\s+/i, '');

    try {
      const payload = jwt.verify(
        token,
        process.env.JWT_SECRET || 'secret',
      ) as jwt.JwtPayload;

      // Ambil sub (boleh string atau number)
      const rawSub = payload.sub;

      let userId: number | null = null;

      if (typeof rawSub === 'number') {
        userId = rawSub;
      } else if (typeof rawSub === 'string' && !isNaN(Number(rawSub))) {
        userId = Number(rawSub);
      }

      if (!userId) {
        throw new UnauthorizedException('Invalid token payload');
      }

      // Ambil user dari database
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      // Tempel ke req
      req.user = user;
    } catch (err) {
      // Token invalid → log saja, biarkan route yang butuh auth menolak
      console.log('JWT error:', err instanceof Error ? err.message : err);
    }

    next();
  }
}
