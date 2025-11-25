import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class GoogleLoginDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(10, { message: 'Token minimal 10 karakter' })
  token: string; // Google ID Token
}
