import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class MonthlyChargeEntryDto {
  @IsString()
  memberId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9_999_999)
  amountTaka!: number;
}

export class MonthlyChargesDto {
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month!: number;

  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => MonthlyChargeEntryDto)
  entries!: MonthlyChargeEntryDto[];
}
