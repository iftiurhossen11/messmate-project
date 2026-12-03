import {
  Body,
  Controller,
  Get,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, type AuthenticatedRequest } from '../auth/auth.guard.js';
import { MealsService } from './meals.service.js';
import { MonthlyChargesDto } from './dto/monthly-charges.dto.js';
import { DailyMealsDto, DailyMealsQuery } from './dto/daily-meals.dto.js';
import { Req } from '@nestjs/common';

@Controller('meals')
@UseGuards(AuthGuard)
export class MealsController {
  constructor(private readonly mealsService: MealsService) {}

  @Get('daily')
  getDailyMeals(
    @Req() request: AuthenticatedRequest,
    @Query() query: DailyMealsQuery,
  ) {
    return this.mealsService.getDailyMeals(request.user, query.date);
  }

  @Put('daily')
  saveDailyMeals(
    @Req() request: AuthenticatedRequest,
    @Body() input: DailyMealsDto,
  ) {
    return this.mealsService.saveDailyMeals(request.user, input);
  }

  @Get('monthly-charges')
  getMonthlyCharges(
    @Req() request: AuthenticatedRequest,
    @Query('year') year?: string,
    @Query('month') month?: string,
  ) {
    const now = new Date();
    const parsedYear = year ? Number(year) : now.getFullYear();
    const parsedMonth = month ? Number(month) : now.getMonth() + 1;
    return this.mealsService.getMonthlyCharges(
      request.user,
      parsedYear,
      parsedMonth,
    );
  }

  @Put('monthly-charges')
  saveMonthlyCharges(
    @Req() request: AuthenticatedRequest,
    @Body() input: MonthlyChargesDto,
  ) {
    return this.mealsService.saveMonthlyCharges(request.user, input);
  }
}
