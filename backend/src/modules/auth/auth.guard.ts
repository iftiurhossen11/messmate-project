import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { parse } from 'cookie';
import { AuthService, SESSION_COOKIE, type SessionUser } from './auth.service.js';

export type AuthenticatedRequest = Request & { user: SessionUser };

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = parse(request.headers.cookie ?? '')[SESSION_COOKIE];
    if (!token) {
      throw new UnauthorizedException('Please log in to continue.');
    }
    request.user = await this.authService.authenticate(token);
    return true;
  }
}
