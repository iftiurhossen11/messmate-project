import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { MessesModule } from './modules/messes/messes.module.js';
import { MealsModule } from './modules/meals/meals.module.js';
import { DepositsModule } from './modules/deposits/deposits.module.js';
import { ExpensesModule } from './modules/expenses/expenses.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { DatabaseModule } from './database/database.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { MembersModule } from './modules/members/members.module.js';

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    HealthModule,
    MessesModule,
    MembersModule,
    MealsModule,
    DepositsModule,
    ExpensesModule,
    ReportsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
