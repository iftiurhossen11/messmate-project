import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { getActiveMessId, requireMessRole } from '../../common/mess-access.js';
import type { SessionUser } from '../auth/auth.service.js';
import { MonthlyChargesDto } from './dto/monthly-charges.dto.js';
import { DailyMealsDto } from './dto/daily-meals.dto.js';

@Injectable()
export class MealsService {
  constructor(private readonly prisma: PrismaService) {}

  async getMonthlyCharges(user: SessionUser, year: number, month: number) {
    const messId = getActiveMessId(user);
    const members = await this.prisma.messMember.findMany({
      where: { messId, status: 'ACTIVE' },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        monthlyMealCharges: { where: { year, month }, select: { amountPaisa: true } },
      },
      orderBy: { joinedAt: 'asc' },
    });

    return {
      year,
      month,
      entries: members.map((member) => ({
        memberId: member.id,
        name: member.user.fullName,
        email: member.user.email,
        amountPaisa: member.monthlyMealCharges[0]?.amountPaisa ?? null,
      })),
    };
  }

  async getDailyMeals(user: SessionUser, dateValue: string) {
    const messId = getActiveMessId(user);
    const date = new Date(`${dateValue.slice(0, 10)}T00:00:00.000Z`);
    const records = await this.prisma.mealRecord.findMany({
      where: { messId, date },
      select: { memberId: true, lunchCount: true, dinnerCount: true },
    });
    const recorded = new Map(records.map((record) => [record.memberId, record]));
    const members = await this.prisma.messMember.findMany({
      where: { messId, status: 'ACTIVE' },
      include: { user: { select: { fullName: true, email: true } } },
      orderBy: { joinedAt: 'asc' },
    });

    return {
      date: dateValue.slice(0, 10),
      entries: members.map((member) => {
        const record = recorded.get(member.id);
        return {
          memberId: member.id,
          name: member.user.fullName,
          email: member.user.email,
          lunchCount: record?.lunchCount ?? 0,
          dinnerCount: record?.dinnerCount ?? 0,
        };
      }),
    };
  }

  async saveDailyMeals(user: SessionUser, input: DailyMealsDto) {
    const messId = requireMessRole(user, ['OWNER', 'MANAGER', 'ACCOUNTANT']);
    const uniqueMemberIds = new Set(input.entries.map((entry) => entry.memberId));
    if (uniqueMemberIds.size !== input.entries.length) {
      throw new ForbiddenException('A member can only have one record per day.');
    }

    const members = await this.prisma.messMember.findMany({
      where: {
        messId,
        status: 'ACTIVE',
        id: { in: [...uniqueMemberIds] },
      },
      select: { id: true },
    });
    if (members.length !== uniqueMemberIds.size) {
      throw new NotFoundException('One or more members do not belong to this mess.');
    }

    const date = new Date(`${input.date.slice(0, 10)}T00:00:00.000Z`);
    await this.prisma.$transaction(async (transaction) => {
      for (const entry of input.entries) {
        await transaction.mealRecord.upsert({
          where: {
            messId_memberId_date: { messId, memberId: entry.memberId, date },
          },
          create: {
            messId,
            memberId: entry.memberId,
            date,
            lunchCount: entry.lunchCount,
            dinnerCount: entry.dinnerCount,
          },
          update: {
            lunchCount: entry.lunchCount,
            dinnerCount: entry.dinnerCount,
          },
        });
        await transaction.auditLog.create({
          data: {
            messId,
            userId: user.id,
            action: 'DAILY_MEALS_UPDATED',
            entityType: 'MealRecord',
            entityId: entry.memberId,
            details: JSON.stringify({
              date: input.date.slice(0, 10),
              lunchCount: entry.lunchCount,
              dinnerCount: entry.dinnerCount,
            }),
          },
        });
      }
    });

    return this.getDailyMeals(user, input.date);
  }

  async saveMonthlyCharges(user: SessionUser, input: MonthlyChargesDto) {
    const messId = requireMessRole(user, ['OWNER', 'MANAGER', 'ACCOUNTANT']);
    const entries = input.entries;
    const uniqueMemberIds = new Set(entries.map((entry) => entry.memberId));
    if (uniqueMemberIds.size !== entries.length) {
      throw new ForbiddenException('A member can only have one charge per month.');
    }

    const members = await this.prisma.messMember.findMany({
      where: {
        messId,
        status: 'ACTIVE',
        id: { in: [...uniqueMemberIds] },
      },
      select: { id: true },
    });
    if (members.length !== uniqueMemberIds.size) {
      throw new NotFoundException('One or more members do not belong to this mess.');
    }

    await this.prisma.$transaction(async (transaction) => {
      for (const entry of entries) {
        if (entry.amountTaka === 0) {
          await transaction.monthlyMealCharge.deleteMany({
            where: {
              messId,
              memberId: entry.memberId,
              year: input.year,
              month: input.month,
            },
          });
        } else {
          await transaction.monthlyMealCharge.upsert({
            where: {
              messId_memberId_year_month: {
                messId,
                memberId: entry.memberId,
                year: input.year,
                month: input.month,
              },
            },
            create: {
              messId,
              memberId: entry.memberId,
              year: input.year,
              month: input.month,
              amountPaisa: entry.amountTaka * 100,
            },
            update: { amountPaisa: entry.amountTaka * 100 },
          });
        }

        await transaction.auditLog.create({
          data: {
            messId,
            userId: user.id,
            action: 'MEAL_CHARGE_UPDATED',
            entityType: 'MonthlyMealCharge',
            entityId: entry.memberId,
            details: JSON.stringify({
              year: input.year,
              month: input.month,
              amountTaka: entry.amountTaka,
            }),
          },
        });
      }
    });

    return this.getMonthlyCharges(user, input.year, input.month);
  }
}
