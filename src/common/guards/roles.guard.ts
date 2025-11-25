import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { RequestWithUser } from '../types/request-with-user';

/**
 * RolesGuard - Guard untuk mengecek multiple roles
 * Berbeda dengan RoleGuard (singular) yang hanya support 1 role,
 * RolesGuard ini bisa menerima array of roles
 *
 * Contoh penggunaan:
 * @UseGuards(JwtAuthGuard, new RolesGuard(['admin', 'user']))
 */
export class RolesGuard implements CanActivate {
  constructor(private readonly allowedRoles: string[]) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;

    // Cek apakah user ada dan memiliki role
    if (!user || !user.role) {
      throw new ForbiddenException('Unauthorized: User tidak memiliki role');
    }

    // Cek apakah role user ada dalam daftar allowedRoles
    const userRole = user.role.toLowerCase();
    const hasPermission = this.allowedRoles.some(
      (role) => role.toLowerCase() === userRole,
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        `Forbidden: Role '${user.role}' tidak diizinkan. Role yang diizinkan: ${this.allowedRoles.join(', ')}`,
      );
    }

    console.log('✅ RolesGuard - User role:', user.role);
    console.log('✅ RolesGuard - Allowed roles:', this.allowedRoles);

    return true;
  }
}
