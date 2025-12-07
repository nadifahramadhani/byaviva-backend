import {
  // IsInt,
  IsNotEmpty,
  IsString,
  IsDateString,
  IsOptional,
} from 'class-validator';

export class CreateRescheduleDto {
  // @IsInt()
  // @IsNotEmpty()
  // bookingId: number;

  @IsDateString() // Format ISO: "2025-03-18T09:00:00Z"
  @IsNotEmpty()
  newDate: string; // Ini mewakili Tanggal & Jam Start baru yang dipilih user

  @IsString()
  @IsOptional()
  alasan?: string; // Opsional sesuai UI (tidak terlihat field alasan text, tapi ada di schema)
}
