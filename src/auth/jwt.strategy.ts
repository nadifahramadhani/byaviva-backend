import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service'; // Sesuaikan path prisma kamu

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), // Ambil token dari Header: Authorization Bearer ...
      ignoreExpiration: false, // Tolak jika token kadaluarsa
      secretOrKey: process.env.JWT_SECRET || 'rahasia_negara', // Ganti dengan secret key kamu (sebaiknya taruh di .env)
    });
  }

  // Method ini jalan OTOMATIS jika token valid
  async validate(payload: any) {
    // 1. Pastikan convert ID ke Number agar Prisma bisa baca
    const userId = parseInt(payload.sub, 10);

    // 2. Cari User
    const user = await this.prisma.user.findUnique({
      where: { id: userId }, // Sekarang tipe datanya sudah pasti Number
    });

    if (!user) {
      throw new UnauthorizedException(
        'User tidak ditemukan atau sudah dihapus',
      );
    }

    // 3. Return data user + ROLE
    return {
      id: user.id,
      email: user.email,
      role: user.role, // Pastikan role ini terbawa
      name: user.name,
    };
  }
}
