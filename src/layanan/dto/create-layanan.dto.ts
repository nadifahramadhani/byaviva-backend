import {
  IsNotEmpty,
  IsString,
  IsInt,
  Min,
  IsBoolean,
  IsOptional,
  IsNumber,
} from 'class-validator';

export class CreateLayananDto {
  @IsNotEmpty()
  @IsString()
  nama: string;

  // @IsNotEmpty()
  // @IsString()
  // kategori: string;

  @IsNotEmpty()
  @IsInt()
  @Min(0)
  harga: number;

  @IsNotEmpty()
  @IsString()
  deskripsi: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsNotEmpty()
  @IsNumber()
  konsepId: number;
}
