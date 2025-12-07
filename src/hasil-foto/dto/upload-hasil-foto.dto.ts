import { IsOptional, IsString } from 'class-validator';

export class UploadHasilFotoDto {
  @IsOptional()
  @IsString()
  deskripsi?: string;
}
