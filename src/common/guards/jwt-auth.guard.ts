import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core'; // <--- Wajib Import
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../decorator/public.decorator'; // Import decorator tadi

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    // 1. Cek apakah route ini punya stempel @Public?
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // 2. Kalau Public, langsung izinkan (return true)
    if (isPublic) {
      return true;
    }

    // 3. Kalau tidak Public, jalankan pengecekan token standar
    return super.canActivate(context);
  }
}
