import { IsEnum, IsNotEmpty, IsString, IsOptional } from 'class-validator';
import { PaymentStatus } from '@prisma/client';

export class VerifyPaymentDto {
  @IsEnum(PaymentStatus)
  @IsNotEmpty()
  status: PaymentStatus; // Admin kirim 'paid' atau 'rejected'

  @IsString()
  @IsOptional()
  catatanReject?: string; // Jika ditolak, alasannya apa (opsional)
}
