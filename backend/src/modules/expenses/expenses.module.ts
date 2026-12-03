import {
  Body,
  Controller,
  Get,
  Module,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PrismaService } from '../../database/prisma.service.js';
import { getActiveMessId, requireMessRole } from '../../common/mess-access.js';
import { AuthModule } from '../auth/auth.module.js';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';

class CreateExpenseDto {
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  category!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  description!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10_000_000)
  amountTaka!: number;

  @IsOptional()
  @IsBoolean()
  eligibleForMeals?: boolean;
}

@Controller('expenses')
@UseGuards(AuthGuard)
class ExpensesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.prisma.expense.findMany({
      where: { messId: getActiveMessId(request.user) },
      orderBy: { spentAt: 'desc' },
      take: 200,
    });
  }

  @Post()
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() input: CreateExpenseDto,
  ) {
    const messId = requireMessRole(request.user, ['OWNER', 'MANAGER', 'ACCOUNTANT']);
    return this.prisma.$transaction(async (transaction) => {
      const expense = await transaction.expense.create({
        data: {
          messId,
          category: input.category.trim(),
          description: input.description.trim(),
          amountPaisa: input.amountTaka * 100,
          eligibleForMeals: input.eligibleForMeals ?? false,
        },
      });
      await transaction.auditLog.create({
        data: {
          messId,
          userId: request.user.id,
          action: 'EXPENSE_RECORDED',
          entityType: 'Expense',
          entityId: expense.id,
          details: JSON.stringify({ amountTaka: input.amountTaka, category: input.category }),
        },
      });
      return expense;
    });
  }
}

@Module({ imports: [AuthModule], controllers: [ExpensesController] })
export class ExpensesModule {}
