import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma, type User } from '@prisma/client';
import { compare, hash } from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../../database/prisma.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

export const SESSION_COOKIE = 'messmate_session';
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;
const DUMMY_PASSWORD_HASH =
  '$2b$12$B2rcGFSUsP7fHTz9.2mSjuZfFYMyeaIk1u1MY7FqnziK7wPlnCUwS';

export type SessionUser = {
  id: string;
  fullName: string;
  email: string;
  mess: { id: string; name: string; role: string } | null;
};

type CreatedSession = {
  token: string;
  user: SessionUser;
};

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

function toSessionUser(
  user: User & {
    memberships: Array<{
      role: string;
      mess: { id: string; name: string };
    }>;
  },
): SessionUser {
  const membership = user.memberships[0];
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    mess: membership
      ? {
          id: membership.mess.id,
          name: membership.mess.name,
          role: membership.role,
        }
      : null,
  };
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(input: RegisterDto): Promise<CreatedSession> {
    if (Buffer.byteLength(input.password, 'utf8') > 72) {
      throw new BadRequestException('Password must be at most 72 bytes.');
    }

    const passwordHash = await hash(input.password, 12);
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

    try {
      const user = await this.prisma.$transaction(async (transaction) => {
        const createdUser = await transaction.user.create({
          data: {
            fullName: input.fullName,
            email: input.email,
            passwordHash,
          },
        });
        const mess = await transaction.mess.create({
          data: { name: input.messName },
        });
        await transaction.messMember.create({
          data: {
            userId: createdUser.id,
            messId: mess.id,
            role: 'OWNER',
          },
        });
        await transaction.session.create({
          data: {
            tokenHash: hashToken(token),
            userId: createdUser.id,
            expiresAt,
          },
        });
        await transaction.auditLog.create({
          data: {
            messId: mess.id,
            userId: createdUser.id,
            action: 'MESS_CREATED',
            entityType: 'Mess',
            entityId: mess.id,
          },
        });
        return transaction.user.findUniqueOrThrow({
          where: { id: createdUser.id },
          include: {
            memberships: {
              where: { status: 'ACTIVE' },
              include: { mess: true },
              orderBy: { joinedAt: 'asc' },
              take: 1,
            },
          },
        });
      });

      return { token, user: toSessionUser(user) };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('An account with this email already exists.');
      }
      throw error;
    }
  }

  async login(input: LoginDto): Promise<CreatedSession> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      include: {
        memberships: {
          where: { status: 'ACTIVE' },
          include: { mess: true },
          orderBy: { joinedAt: 'asc' },
          take: 1,
        },
      },
    });

    const validPassword = await compare(
      input.password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );
    if (!user || !validPassword) {
      throw new UnauthorizedException('Email or password is incorrect.');
    }

    const token = randomBytes(32).toString('base64url');
    await this.prisma.session.create({
      data: {
        tokenHash: hashToken(token),
        userId: user.id,
        expiresAt: new Date(Date.now() + SESSION_DURATION_MS),
      },
    });
    return { token, user: toSessionUser(user) };
  }

  async authenticate(token: string): Promise<SessionUser> {
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: {
        user: {
          include: {
            memberships: {
              where: { status: 'ACTIVE' },
              include: { mess: true },
              orderBy: { joinedAt: 'asc' },
              take: 1,
            },
          },
        },
      },
    });

    if (!session) {
      throw new UnauthorizedException('Please log in to continue.');
    }
    if (session.expiresAt <= new Date()) {
      await this.prisma.session.deleteMany({ where: { id: session.id } });
      throw new UnauthorizedException('Your session has expired. Please log in again.');
    }

    return toSessionUser(session.user);
  }

  async logout(token: string) {
    await this.prisma.session.deleteMany({
      where: { tokenHash: hashToken(token) },
    });
  }
}
