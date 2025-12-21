import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service';
import { JwtService } from '@nestjs/jwt'; // <--- Ganti import ini
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { GoogleLoginDto } from './dto/google-login.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService, // <--- Inject Service Bawaan NestJS
  ) {}

  // Function helper manual 'signJwt' DIHAPUS saja, kita pakai yang bawaan.

  async register(request: RegisterDto) {
    const email = request.email.toLowerCase();

    const exists = await this.prisma.user.findUnique({ where: { email } });
    if (exists) {
      throw new ConflictException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(request.password, 10);

    const user = await this.prisma.user.create({
      data: {
        name: request.name,
        email,
        phone: request.phone,
        password: hashedPassword,
        // Default role bisa diatur disini, admin atau user
        role: 'user',
        provider: 'local',
      },
    });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
  }

  async login(request: LoginDto) {
    const email = request.email.toLowerCase();

    const user = await this.prisma.user.findUnique({ where: { email } });

    // Validasi User
    if (!user) throw new UnauthorizedException('Invalid credentials');
    if (user.provider !== 'local')
      throw new BadRequestException('Please use Google login');
    if (!user.password) throw new UnauthorizedException('Invalid credentials');

    // Cek Password
    const match = await bcrypt.compare(request.password, user.password);
    if (!match) throw new UnauthorizedException('Invalid credentials');

    // --- BIKIN TOKEN (CARA NESTJS) ---
    // Payload harus punya 'sub' agar JwtStrategy bisa membacanya
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const token = this.jwtService.sign(payload); // Otomatis pakai Secret dari AuthModule

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      token, // Return tokennya
    };
  }

  // Google Login
  async google(request: GoogleLoginDto) {
    // Simulasi Payload (Nanti ganti verifikasi asli)
    const fakePayload = {
      email: 'user@gmail.com',
      name: 'Google User',
      sub: request.token, // Anggap ini ID unik dari Google
    };

    let user = await this.prisma.user.findUnique({
      where: { email: fakePayload.email },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          name: fakePayload.name,
          email: fakePayload.email,
          provider: 'google',
          providerId: fakePayload.sub,
          role: 'user',
        },
      });
    }

    // Bikin Token
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    const token = this.jwtService.sign(payload);

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      provider: 'google',
      token,
    };
  }

  async validateGoogleUser(googleUser: any) {
    const { email, firstName, lastName, picture, accessToken } = googleUser;

    let user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          name: `${firstName} ${lastName}`,
          email,
          provider: 'google',
          providerId: accessToken, // or some unique ID from Google
          role: 'user',
        },
      });
    }

    return user;
  }

  async generateToken(user: any) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const token = this.jwtService.sign(payload);

    return {
      access_token: token,
    };
  }

  logout() {
    return { message: 'Logged out successfully' };
  }
}
