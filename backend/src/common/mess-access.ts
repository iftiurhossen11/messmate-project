import { ForbiddenException } from '@nestjs/common';
import type { SessionUser } from '../modules/auth/auth.service.js';

export function getActiveMessId(user: SessionUser) {
  if (!user.mess) {
    throw new ForbiddenException('You do not belong to an active mess.');
  }
  return user.mess.id;
}

export function requireMessRole(user: SessionUser, roles: string[]) {
  const messId = getActiveMessId(user);
  if (!roles.includes(user.mess!.role)) {
    throw new ForbiddenException('You do not have permission to change this record.');
  }
  return messId;
}
