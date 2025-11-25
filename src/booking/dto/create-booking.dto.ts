import {
  IsNotEmpty,
  IsInt,
  IsString,
  IsOptional,
  IsEmail,
  IsDateString,
  Matches,
} from 'class-validator';

export class CreateBookingDto {
  @IsInt()
  @IsNotEmpty()
  layananId: number;

  @IsInt()
  @IsOptional()
  konsepId?: number;

  // --- DATA CLIENT ---
  @IsString()
  @IsNotEmpty()
  clientName: string;

  @IsString()
  @IsNotEmpty()
  clientPhone: string;

  @IsEmail()
  @IsOptional()
  clientEmail?: string;

  // --- DATA LOKASI ---
  @IsString()
  @IsNotEmpty()
  lokasi: string;

  // --- DATA JADWAL ---
  @IsDateString()
  @IsNotEmpty()
  tanggalBooking: string; // Format: "2025-10-25"

  @IsString()
  @IsNotEmpty()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Format waktu harus HH:MM',
  })
  startTime: string; // Format: "10:00"

  @IsString()
  @IsNotEmpty()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Format waktu harus HH:MM',
  })
  endTime: string; // Format: "12:00"

  // --- DATA DISKUSI (Opsional) ---
  @IsDateString()
  @IsOptional()
  tanggalDiskusiAwal?: string;

  @IsDateString()
  @IsOptional()
  tanggalDiskusiAkhir?: string;
}
