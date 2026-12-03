import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsInt,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class DailyMealEntryDto {
  @IsString()
  memberId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  lunchCount!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  dinnerCount!: number;
}

export class DailyMealsDto {
  @IsDateString()
  date!: string;

  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => DailyMealEntryDto)
  entries!: DailyMealEntryDto[];
}

export class DailyMealsQuery {
  @IsDateString()
  date!: string;
}
