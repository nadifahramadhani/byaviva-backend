// src/common/decorator/get-user.decorator.ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const GetUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    // Guard (JwtAuthGuard) akan menempelkan payload token ke request.user
    if (!request.user) {
      return null;
    }
    return data ? request.user[data] : request.user;
  },
);
