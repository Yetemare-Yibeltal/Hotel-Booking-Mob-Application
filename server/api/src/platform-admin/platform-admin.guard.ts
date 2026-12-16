import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AuthUser } from '../auth/auth.types';

@Injectable()
export class PlatformAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();

    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    const isPlatformAdmin =
      user.roles.includes('PLATFORM_ADMIN') || user.roles.includes('SUPER_ADMIN');

    if (!isPlatformAdmin) {
      throw new ForbiddenException('Platform administrator access is required');
    }

    return true;
  }
}
