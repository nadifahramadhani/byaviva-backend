import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer'; // Wajib import ini

export class CreateLayananDto {
  @IsNotEmpty()
  @IsString()
  nama: string;

  @IsNotEmpty()
  @Type(() => Number) // PENTING: Ubah string dari FormData jadi Number
  @IsNumber()
  @Min(0)
  harga: number;

  @IsNotEmpty()
  @IsString()
  deskripsi: string;

  @IsOptional() // Foto opsional karena dihandle upload terpisah/digabung logicnya
  @IsString()
  fotoUrl?: string;

  @IsNotEmpty()
  @Type(() => Number) // PENTING: Ubah string dari FormData jadi Number
  @IsInt()
  konsepId: number; // Pastikan nama ini sama persis dengan yang dikirim frontend

  @IsOptional()
  isActive?: boolean;
}
