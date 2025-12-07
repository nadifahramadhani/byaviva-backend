import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsDateString,
  Matches,
} from 'class-validator';
import { EventCategory } from '@prisma/client';

export class CreateScheduleDto {
  @IsNotEmpty()
  @IsString()
  title: string;

  @IsNotEmpty()
  @IsDateString() // Menerima format "2025-10-06"
  tanggal: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Format waktu harus HH:mm',
  })
  startTime: string; // Contoh: "09:00"

  @IsNotEmpty()
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Format waktu harus HH:mm',
  })
  endTime: string; // Contoh: "11:00"

  @IsOptional()
  @IsString()
  deskripsi?: string;

  @IsNotEmpty()
  @IsEnum(EventCategory)
  category: EventCategory; // Mapping dari pilihan warna di UI
}
