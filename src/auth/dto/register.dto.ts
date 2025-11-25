import {
  IsString,
  IsNotEmpty,
  IsEmail,
  MinLength,
  IsOptional,
} from 'class-validator';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEmail({}, { message: 'Format email salah' })
  @IsNotEmpty()
  email: string;

  @IsString()
  @MinLength(6, { message: 'Password minimal 6 karakter' })
  password: string;

  // Karena pakai tanda tanya (optional), WAJIB pakai @IsOptional
  @IsOptional()
  @IsString()
  phone?: string;
}
