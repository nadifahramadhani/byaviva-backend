import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateKonsepDto {
  @IsNotEmpty()
  @IsString()
  judul: string;

  // @IsNotEmpty()
  // @IsString()
  // kategori: string;

  // @IsNotEmpty()
  // @IsInt()
  // @Min(0)
  // harga: number;

  @IsNotEmpty()
  @IsString()
  deskripsi: string;

  @IsNotEmpty()
  @IsString()
  fotoUrl: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
