import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { GetScheduleFilterDto } from './dto/get-schedule-filter.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class ScheduleService {
  constructor(private prisma: PrismaService) {}

  // 1. Tambah Event Baru (Sesuai UI Add Event)
  async create(data: CreateScheduleDto) {
    return this.prisma.kalender.create({
      data: {
        title: data.title,
        tanggal: new Date(data.tanggal), // Convert string ke DateTime object
        startTime: data.startTime,
        endTime: data.endTime,
        deskripsi: data.deskripsi,
        category: data.category,
        isBooked: true, // Default true karena dibuat manual
        // bookingId null karena ini manual event, bukan dari transaksi booking
      },
    });
  }

  // 2. Ambil Data (Untuk Tampilan Month/Week/Day)
  async findAll(filter: GetScheduleFilterDto) {
    const { startDate, endDate, search } = filter;

    const whereClause: Prisma.KalenderWhereInput = {
      // Filter Tanggal (Wajib untuk performa kalender)
      ...(startDate &&
        endDate && {
          tanggal: {
            gte: new Date(startDate),
            lte: new Date(endDate),
          },
        }),
      // Filter Search (Title atau Deskripsi)
      ...(search && {
        OR: [
          { title: { contains: search } }, // Hapus mode: 'insensitive' jika pake MySQL default
          { deskripsi: { contains: search } },
        ],
      }),
    };

    const events = await this.prisma.kalender.findMany({
      where: whereClause,
      include: {
        booking: {
          // Include data booking jika event ini hasil generate dari transaksi
          select: {
            client: true, // Ambil nama client jika ada
            bookingNumber: true,
          },
        },
      },
      orderBy: {
        tanggal: 'asc', // Urutkan tanggal
      },
    });

    // Opsional: Sorting kedua berdasarkan startTime string
    // Karena Prisma sort string "08:00" vs "09:00" sudah benar secara alphanumeric
    return events.sort((a, b) => {
      if (a.tanggal.getTime() === b.tanggal.getTime()) {
        return (a.startTime || '').localeCompare(b.startTime || '');
      }
      return 0;
    });
  }

  // 3. Detail Event (Saat event diklik)
  async findOne(id: number) {
    return this.prisma.kalender.findUnique({
      where: { id },
      include: { booking: true },
    });
  }

  // 4. Delete Event
  async remove(id: number) {
    return this.prisma.kalender.delete({ where: { id } });
  }
}
