import {
  Body,
  Controller,
  HttpCode,
  Post,
  UseGuards,
  Get,
  Req,
  Res,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { ValidationService } from 'src/common/validation.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AuthGuard } from '@nestjs/passport'; // Pastikan import ini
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

  @Get('me')
  @UseGuards(AuthGuard('jwt')) // Guard ini yang akan memanggil JwtStrategy
  async getProfile(@Req() req) {
    // req.user ini otomatis diisi oleh Passport saat token valid
    // Isinya: { id: 1, email: '...', role: 'user' }
    return req.user;
  }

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

  // @Post('google')
  // @HttpCode(200)
  // async google(@Body() body: GoogleLoginDto) {
  //   const request = this.validation.validate(GoogleLoginValidation, body);
  //   return {
  //     data: await this.authService.google(request),
  //   };
  // }
  @Get('google')
  @UseGuards(AuthGuard('google'))
  async googleAuth(@Req() req) {}

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleAuthRedirect(@Req() req, @Res() res) {
    const user = await this.authService.validateGoogleUser(req.user);
    const jwtResult = await this.authService.generateToken(user);

    // DEBUG: Lihat isi aslinya di Terminal Backend
    console.log('👉 DEBUG JWT RESULT:', jwtResult);

    // LOGIC AMAN: Cek apakah dia String atau Object
    let tokenString = '';

    if (typeof jwtResult === 'string') {
      tokenString = jwtResult;
    } else if (typeof jwtResult === 'object' && jwtResult !== null) {
      // Coba ambil accessToken atau access_token
      // Pakai 'as any' biar Typescript tidak rewel sementara
      tokenString =
        (jwtResult as any).accessToken || (jwtResult as any).access_token || '';
    }

    // Redirect
    // Pastikan port frontend benar (biasanya 3000 atau 3001)
    return res.redirect(`http://localhost:3001/dashboard?token=${tokenString}`);
  }

  @Post('logout')
  @HttpCode(200)
  logout() {
    return this.authService.logout();
  }
}
