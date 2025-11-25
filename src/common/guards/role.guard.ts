import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { RequestWithUser } from '../types/request-with-user';

export class RoleGuard implements CanActivate {
  constructor(private readonly requiredRole: string) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;

    if (!user || !user.role) {
      throw new ForbiddenException('Unauthorized');
    }

    if (user.role.toLowerCase() !== this.requiredRole.toLowerCase()) {
      throw new ForbiddenException('Forbidden: role tidak diizinkan');
    }

    console.log('Role pada req.user:', user.role);
    console.log('Required role:', this.requiredRole);

    return true;
  }
}
