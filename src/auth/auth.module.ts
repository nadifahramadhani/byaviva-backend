import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';
import { PrismaService } from 'src/common/prisma.service';
import { GoogleStrategy } from './google.strategy';
// import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard'; <--- HAPUS INI JIKA TIDAK DIPAKAI DI SINI

@Module({
  imports: [
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'rahasia_negara',
      signOptions: { expiresIn: '7d' },
    }),
  ],
  controllers: [AuthController],

  // Providers cukup ini saja:
  providers: [AuthService, JwtStrategy, PrismaService, GoogleStrategy],

  // HAPUS JwtAuthGuard DARI SINI:
  exports: [AuthService, JwtModule, PassportModule],
})
export class AuthModule {}
