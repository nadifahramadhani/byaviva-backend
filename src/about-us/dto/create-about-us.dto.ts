import { IsString, IsNotEmpty, IsOptional, MaxLength } from 'class-validator';

export class CreateAboutUsDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  judul: string;

  @IsOptional()
  @IsString()
  deskripsi?: string;

  @IsOptional()
  @IsString()
  fotoUrl?: string;
}
