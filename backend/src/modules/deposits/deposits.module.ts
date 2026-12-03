import {
  Body,
  Controller,
  Get,
  Module,
  NotFoundException,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { PrismaService } from '../../database/prisma.service.js';
import { getActiveMessId, requireMessRole } from '../../common/mess-access.js';
import { AuthModule } from '../auth/auth.module.js';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';

class CreateDepositDto {
  @IsString()
  memberId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10_000_000)
  amountTaka!: number;

  @IsIn(['CASH', 'BANK', 'BKASH', 'NAGAD'])
  method!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}

@Controller('deposits')
@UseGuards(AuthGuard)
class DepositsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.prisma.deposit.findMany({
      where: { messId: getActiveMessId(request.user) },
      include: {
        member: { include: { user: { select: { fullName: true, email: true } } } },
      },
      orderBy: { depositedAt: 'desc' },
      take: 200,
    });
  }

  @Post()
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() input: CreateDepositDto,
  ) {
    const messId = requireMessRole(request.user, ['OWNER', 'MANAGER', 'ACCOUNTANT']);
    const member = await this.prisma.messMember.findFirst({
      where: { id: input.memberId, messId, status: 'ACTIVE' },
      select: { id: true },
    });
    if (!member) {
      throw new NotFoundException('Member not found in this mess.');
    }

    return this.prisma.$transaction(async (transaction) => {
      const deposit = await transaction.deposit.create({
        data: {
          messId,
          memberId: member.id,
          amountPaisa: input.amountTaka * 100,
          method: input.method,
          note: input.note,
        },
      });
      await transaction.auditLog.create({
        data: {
          messId,
          userId: request.user.id,
          action: 'DEPOSIT_RECORDED',
          entityType: 'Deposit',
          entityId: deposit.id,
          details: JSON.stringify({ amountTaka: input.amountTaka, method: input.method }),
        },
      });
      return deposit;
    });
  }
}

@Module({ imports: [AuthModule], controllers: [DepositsController] })
export class DepositsModule {}
