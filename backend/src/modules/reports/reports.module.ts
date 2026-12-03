import { Controller, Get, Module, Query, Req, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, Max, Min, ValidateIf } from 'class-validator';
import { PrismaService } from '../../database/prisma.service.js';
import { getActiveMessId } from '../../common/mess-access.js';
import { AuthModule } from '../auth/auth.module.js';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';

class MonthlyReportQuery {
  @ValidateIf((query: MonthlyReportQuery) => query.year !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(9999)
  year?: number;

  @ValidateIf((query: MonthlyReportQuery) => query.month !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;
}

@Controller('reports')
@UseGuards(AuthGuard)
class ReportsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('monthly')
  async monthly(
    @Req() request: AuthenticatedRequest,
    @Query() query: MonthlyReportQuery,
  ) {
    const messId = getActiveMessId(request.user);
    const now = new Date();
    const year = query.year ?? now.getUTCFullYear();
    const month = query.month ?? now.getUTCMonth() + 1;
    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 1));
    const [charges, deposits, expenses] = await Promise.all([
      this.prisma.monthlyMealCharge.findMany({
        where: { messId, year, month },
        select: {
          amountPaisa: true,
          member: {
            select: { id: true, user: { select: { fullName: true } } },
          },
        },
      }),
      this.prisma.deposit.groupBy({
        by: ['memberId'],
        where: { messId, status: 'VERIFIED', depositedAt: { gte: start, lt: end } },
        _sum: { amountPaisa: true },
      }),
      this.prisma.expense.aggregate({
        where: { messId, spentAt: { gte: start, lt: end } },
        _sum: { amountPaisa: true },
      }),
    ]);

    const depositByMember = new Map(
      deposits.map((deposit) => [deposit.memberId, deposit._sum.amountPaisa ?? 0]),
    );
    const totalChargesPaisa = charges.reduce((sum, charge) => sum + charge.amountPaisa, 0);
    const totalDepositsPaisa = deposits.reduce(
      (sum, deposit) => sum + (deposit._sum.amountPaisa ?? 0),
      0,
    );
    const totalExpensesPaisa = expenses._sum.amountPaisa ?? 0;

    return {
      messId,
      year,
      month,
      totals: {
        mealChargesPaisa: totalChargesPaisa,
        depositsPaisa: totalDepositsPaisa,
        expensesPaisa: totalExpensesPaisa,
        balancePaisa: totalDepositsPaisa - totalExpensesPaisa,
        outstandingDuesPaisa: charges.reduce(
          (sum, charge) =>
            sum + Math.max(0, charge.amountPaisa - (depositByMember.get(charge.member.id) ?? 0)),
          0,
        ),
      },
      members: charges.map((charge) => ({
        memberId: charge.member.id,
        name: charge.member.user.fullName,
        mealChargePaisa: charge.amountPaisa,
        depositsPaisa: depositByMember.get(charge.member.id) ?? 0,
        duePaisa: Math.max(
          0,
          charge.amountPaisa - (depositByMember.get(charge.member.id) ?? 0),
        ),
      })),
    };
  }
}

@Module({ imports: [AuthModule], controllers: [ReportsController] })
export class ReportsModule {}
