import {
  IsString,
  IsNotEmpty,
  MaxLength,
  IsEnum,
  IsDateString,
  IsOptional, // Diperlukan untuk properti yang tidak wajib diisi
} from 'class-validator';

// Enum untuk Status Portfolio
export enum PortfolioStatus {
  draft = 'draft',
  publish = 'publish',
}

// DTO untuk pembuatan portfolio.
export class CreatePortfolioDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  judul: string;

  @IsNotEmpty()
  @IsString()
  deskripsi: string;

  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  tags: string;

  // Tanggal harus dikirim dalam format ISO-8601 LENGKAP (cth: "2025-11-24T10:00:00.000Z")
  @IsNotEmpty()
  @IsDateString()
  tanggal: string;

  @IsNotEmpty()
  @IsString()
  fotoUrl: string;

  // Status dan Visibility bersifat opsional karena memiliki @default di Prisma
  @IsOptional()
  @IsEnum(PortfolioStatus)
  status?: PortfolioStatus;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  visibility?: string;

  // createdAt HARUS dihilangkan/opsional karena diisi oleh @default(now()) Prisma
  @IsOptional()
  @IsDateString()
  createdAt?: string;
}
