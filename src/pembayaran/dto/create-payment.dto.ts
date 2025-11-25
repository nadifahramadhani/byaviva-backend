// dto/create-payment.dto.ts
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { PaymentType } from '@prisma/client';

export class CreatePaymentDto {
  @IsInt()
  @IsNotEmpty()
  bookingId: number;

  @IsEnum(PaymentType)
  @IsNotEmpty()
  tipe: PaymentType; // 'DP' atau 'PELUNASAN'

  @IsInt()
  @IsNotEmpty()
  jumlah: number; // Nominal yang dibayar user

  @IsString()
  @IsOptional() // Nanti diisi oleh logic file upload controller
  buktiBayarUrl?: string;
}
