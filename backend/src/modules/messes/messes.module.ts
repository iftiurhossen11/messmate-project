import { Body, Controller, Get, Module, NotFoundException, Patch, Req, UseGuards } from '@nestjs/common';
import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';
import { PrismaService } from '../../database/prisma.service.js';
import { AuthModule } from '../auth/auth.module.js';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';
import { getActiveMessId, requireMessRole } from '../../common/mess-access.js';

class UpdateMessDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @IsIn(['FIXED', 'VARIABLE'])
  billingMode!: string;
}

@Controller('messes')
@UseGuards(AuthGuard)
class MessesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async current(@Req() request: AuthenticatedRequest) {
    const mess = await this.prisma.mess.findUnique({
      where: { id: getActiveMessId(request.user) },
      include: { _count: { select: { members: true } } },
    });
    if (!mess) throw new NotFoundException('Mess not found.');
    return {
      id: mess.id,
      name: mess.name,
      currency: mess.currency,
      billingMode: mess.billingMode,
      memberCount: mess._count.members,
    };
  }

  @Patch()
  async update(
    @Req() request: AuthenticatedRequest,
    @Body() input: UpdateMessDto,
  ) {
    const messId = requireMessRole(request.user, ['OWNER']);
    return this.prisma.$transaction(async (transaction) => {
      const mess = await transaction.mess.update({
        where: { id: messId },
        data: { name: input.name.trim(), billingMode: input.billingMode },
        include: { _count: { select: { members: true } } },
      });
      await transaction.auditLog.create({
        data: {
          messId,
          userId: request.user.id,
          action: 'MESS_SETTINGS_UPDATED',
          entityType: 'Mess',
          entityId: mess.id,
          details: JSON.stringify({ name: mess.name, billingMode: mess.billingMode }),
        },
      });
      return {
        id: mess.id,
        name: mess.name,
        currency: mess.currency,
        billingMode: mess.billingMode,
        memberCount: mess._count.members,
      };
    });
  }
}

@Module({ imports: [AuthModule], controllers: [MessesController] })
export class MessesModule {}
