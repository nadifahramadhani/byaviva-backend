import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { UserFromJwt } from '../../common/types/user-from-jwt';
import { BookingStatus } from '@prisma/client';

@Injectable()
export class BookingReadService {
  constructor(private prisma: PrismaService) {}

  // --- GET ALL BOOKINGS (Admin) ---
  async findAll(
    page: number = 1,
    limit: number = 10,
    search?: string,
    statusFilter?: string,
    packageFilter?: string,
    sortBy?: string,
  ) {
    const skip = (page - 1) * limit;

    // SETUP FILTER
    const whereCondition: any = {};

    if (search) {
      whereCondition.AND = {
        OR: [
          { bookingNumber: { contains: search, mode: 'insensitive' } },
          { client: { clientName: { contains: search, mode: 'insensitive' } } },
        ],
      };
    }

    if (statusFilter && statusFilter !== 'all') {
      whereCondition.status = statusFilter;
    }

    if (packageFilter && packageFilter !== 'all') {
      whereCondition.layanan = { nama: packageFilter };
    }

    // SETUP SORT
    let orderBy: any = { createdAt: 'desc' };
    if (sortBy === 'oldest') orderBy = { createdAt: 'asc' };
    else if (sortBy === 'price_high')
      orderBy = { pricing: { totalAmount: 'desc' } };
    else if (sortBy === 'price_low')
      orderBy = { pricing: { totalAmount: 'asc' } };

    const [data, total] = await Promise.all([
      this.prisma.booking.findMany({
        where: whereCondition,
        skip,
        take: Number(limit),
        orderBy: orderBy,
        include: {
          layanan: true,
          client: true,
          schedule: true,
          pembayaran: true,
          lokasi: true,
          pricing: true,
        },
      }),
      this.prisma.booking.count({ where: whereCondition }),
    ]);

    return {
      data,
      meta: {
        total,
        page: Number(page),
        lastPage: Math.ceil(total / limit),
      },
    };
  }

  // --- GET UPCOMING BOOKINGS (Admin - Tab "Upcoming") ---
  // Sekarang support Filter & Search juga!
  async findUpcoming(
    search?: string,
    statusFilter?: string,
    packageFilter?: string,
    sortBy?: string,
  ) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 7);
    nextWeek.setHours(23, 59, 59, 999);

    // 1. Base Filter (Tanggal)
    const whereCondition: any = {
      schedule: {
        tanggalBooking: {
          gte: today,
          lte: nextWeek,
        },
      },
    };

    // 2. Apply Dynamic Filters (Sama seperti findAll)
    if (search) {
      whereCondition.AND = {
        OR: [
          { bookingNumber: { contains: search, mode: 'insensitive' } },
          { client: { clientName: { contains: search, mode: 'insensitive' } } },
        ],
      };
    }

    if (statusFilter && statusFilter !== 'all') {
      whereCondition.status = statusFilter;
    }

    if (packageFilter && packageFilter !== 'all') {
      whereCondition.layanan = { nama: packageFilter };
    }

    // 3. Sorting
    // Default Upcoming: Berdasarkan Tanggal Event (ASC) agar yang terdekat muncul duluan
    let orderBy: any = { schedule: { tanggalBooking: 'asc' } };

    // Jika user memilih sorting lain, kita override
    if (sortBy === 'price_high') {
      orderBy = { pricing: { totalAmount: 'desc' } };
    } else if (sortBy === 'price_low') {
      orderBy = { pricing: { totalAmount: 'asc' } };
    }
    // Note: Jika 'newest' / 'oldest' (created_at), sebaiknya untuk upcoming
    // tetap default tanggal booking, kecuali user memaksa.
    // Di sini saya biarkan default tanggal booking agar UX upcoming tetap terjaga.

    return this.prisma.booking.findMany({
      where: whereCondition,
      include: {
        layanan: true,
        client: true,
        schedule: true,
        pembayaran: true,
        konsep: true,
        lokasi: true,
        pricing: true,
      },
      orderBy: orderBy,
    });
  }

  // --- GET MY BOOKINGS (User) ---
  async findMyBookings(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: {
        layanan: true,
        schedule: true,
        pembayaran: true,
        pricing: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // --- GET DETAIL BOOKING ---
  async findOne(id: number, user: UserFromJwt) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        layanan: true,
        konsep: true,
        client: true,
        schedule: true,
        pricing: true,
        lokasi: true,
        pembayaran: true,
        diskusi: true,
        folder: true,
        logs: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!booking) {
      throw new NotFoundException(`Booking dengan ID ${id} tidak ditemukan`);
    }

    const isAdmin = user.role === 'admin';
    const isOwner = booking.userId === user.id;

    if (!isAdmin && !isOwner) {
      throw new ForbiddenException(
        'Anda tidak memiliki izin untuk melihat detail booking ini.',
      );
    }

    return booking;
  }
}
