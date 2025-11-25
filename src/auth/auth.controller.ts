import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { ValidationService } from 'src/common/validation.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { GoogleLoginDto } from './dto/google-login.dto';

import {
  LoginValidation,
  GoogleLoginValidation,
  RegisterValidation,
} from './auth.validation';

@Controller('/api/auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private validation: ValidationService,
  ) {}

  @Post('register')
  @HttpCode(200)
  async register(@Body() body: RegisterDto) {
    const request = this.validation.validate(RegisterValidation, body);
    return {
      data: await this.authService.register(request),
    };
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body() body: LoginDto) {
    const request = this.validation.validate(LoginValidation, body);
    return {
      data: await this.authService.login(request),
    };
  }

  @Post('google')
  @HttpCode(200)
  async google(@Body() body: GoogleLoginDto) {
    const request = this.validation.validate(GoogleLoginValidation, body);
    return {
      data: await this.authService.google(request),
    };
  }

  @Post('logout')
  @HttpCode(200)
  logout() {
    return this.authService.logout();
  }
}
