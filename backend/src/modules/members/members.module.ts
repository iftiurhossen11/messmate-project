import { Controller, Get, Module, Req, UseGuards } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { getActiveMessId } from '../../common/mess-access.js';
import { AuthModule } from '../auth/auth.module.js';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';

@Controller('members')
@UseGuards(AuthGuard)
class MembersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.prisma.messMember.findMany({
      where: { messId: getActiveMessId(request.user) },
      select: {
        id: true,
        role: true,
        status: true,
        joinedAt: true,
        user: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { joinedAt: 'asc' },
    });
  }
}

@Module({ imports: [AuthModule], controllers: [MembersController] })
export class MembersModule {}
