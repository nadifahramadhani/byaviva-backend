import { IsString, IsOptional, IsDateString } from 'class-validator';
export class GetScheduleFilterDto {
  @IsOptional()
  @IsDateString()
  startDate?: string; // Untuk filter tampilan Month/Week

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsString()
  search?: string; // Untuk search bar di header
}
