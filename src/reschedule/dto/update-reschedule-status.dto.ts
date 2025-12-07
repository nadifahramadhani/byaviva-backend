import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ReqRescheduleStatus } from '@prisma/client'; // Import Enum dari Prisma

export class UpdateRescheduleStatusDto {
  @IsNotEmpty()
  @IsEnum(ReqRescheduleStatus, {
    message: 'Status harus berupa: approved atau rejected',
  })
  status: ReqRescheduleStatus;

  @IsOptional()
  @IsString()
  catatan?: string; // Alasan admin menerima/menolak
}
