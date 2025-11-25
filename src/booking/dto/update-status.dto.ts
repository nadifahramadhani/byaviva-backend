import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { BookingStatus } from '@prisma/client'; // Pastikan Prisma Client sudah di-generate

export class UpdateStatusDto {
  @IsEnum(BookingStatus, {
    message: `Status harus salah satu dari: ${Object.values(BookingStatus).join(', ')}`,
  })
  @IsNotEmpty()
  status: BookingStatus;

  @IsString()
  @IsOptional()
  catatan?: string; // Field baru untuk pesan log (e.g. "Dibatalkan user", "Lunas via TF")
}
