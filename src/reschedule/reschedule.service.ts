import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service';
import { ReqRescheduleStatus } from '@prisma/client';
import { CreateRescheduleDto } from './dto/create-reschedule.dto';
import { UpdateRescheduleStatusDto } from './dto/update-reschedule-status.dto';

@Injectable()
export class RescheduleService {
  constructor(private prisma: PrismaService) {}

  // --- 1. LOGIC UNTUK KALENDER UI (Cek Slot Kosong) ---
  async getBookingCalendar(bookingId: number) {
    // 1. Ambil Data Booking & Jadwalnya
    const currentBooking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { schedule: true },
    });

    if (!currentBooking || !currentBooking.schedule) {
      throw new NotFoundException('Data booking atau jadwal tidak ditemukan');
    }

    // 2. DETEKSI BULAN & TAHUN DARI JADWAL LAMA
    // Kita konversi ke WIB (UTC+7) agar bulannya akurat sesuai jam Indonesia
    const scheduleDate = new Date(currentBooking.schedule.startTime);
    const wibTime = new Date(scheduleDate.getTime() + 7 * 60 * 60 * 1000);

    const year = wibTime.getUTCFullYear();
    const month = wibTime.getUTCMonth() + 1; // getMonth() mulai dari 0, jadi tambah 1

    // Simpan tanggal booking user dalam format string "YYYY-MM-DD" untuk penanda (highlight)
    const userBookingDateStr = wibTime.toISOString().split('T')[0];

    // 3. Siapkan Range Tanggal Awal & Akhir Bulan tersebut
    // Ingat: new Date(year, monthIndex) -> monthIndex butuh 0-11
    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59); // Tanggal terakhir bulan itu

    // 4. Ambil SEMUA Booking Lain di Bulan Tersebut (Untuk cek penuh/tidak)
    const bookingsInMonth = await this.prisma.bookingSchedule.findMany({
      where: {
        startTime: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
        booking: {
          status: { notIn: ['canceled', 'rejected'] },
        },
      },
      select: { startTime: true },
    });

    // 5. Generate Data Harian (Tanggal 1 s/d 30/31)
    const daysInMonth = endOfMonth.getDate();
    const calendarData: {
      date: string;
      day: number;
      status: string;
      filledSlots: number;
    }[] = [];
    const MAX_SLOTS_PER_DAY = 12; // Asumsi 08.00-19.00

    for (let day = 1; day <= daysInMonth; day++) {
      // Buat object date per hari
      const currentDayDate = new Date(year, month - 1, day);
      // Format ke YYYY-MM-DD (Local Safe)
      const yearStr = currentDayDate.getFullYear();
      const monthStr = String(currentDayDate.getMonth() + 1).padStart(2, '0');
      const dayStr = String(currentDayDate.getDate()).padStart(2, '0');
      const dateString = `${yearStr}-${monthStr}-${dayStr}`;

      // Hitung jumlah booking di tanggal ini
      const bookingsCount = bookingsInMonth.filter((b) => {
        const bDate = new Date(b.startTime.getTime() + 7 * 3600 * 1000);
        return bDate.toISOString().split('T')[0] === dateString;
      }).length;

      // --- TENTUKAN STATUS ---
      let status = 'available';

      if (dateString === userBookingDateStr) {
        status = 'current'; // Ini jadwal dia saat ini (Warna Biru/Spesial)
      } else if (bookingsCount >= MAX_SLOTS_PER_DAY) {
        status = 'full'; // Penuh (Warna Abu)
      }

      calendarData.push({
        date: dateString, // "2025-10-02"
        day: day, // 2
        status: status, // "current" | "full" | "available"
        filledSlots: bookingsCount,
      });
    }

    return {
      month: month, // Backend kasih tau ini bulan apa
      year: year, // Backend kasih tau ini tahun berapa
      calendar: calendarData,
    };
  }

  // --- 2. CREATE REQUEST (Tombol 'Ajukan Reschedule') ---
  async createRequest(
    userId: number,
    bookingId: number,
    dto: CreateRescheduleDto,
  ) {
    // 1. Cari Booking berdasarkan ID dari URL
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId }, // Gunakan variabel bookingId parameter
      include: { schedule: true },
    });

    // 2. Validasi Exist
    if (!booking) {
      throw new NotFoundException(
        `Booking dengan ID ${bookingId} tidak ditemukan.`,
      );
    }

    // 3. [SECURITY] Cek Kepemilikan (User Login vs Pemilik Booking)
    if (booking.userId !== userId) {
      throw new ForbiddenException('Akses Ditolak: Ini bukan booking Anda.');
    }

    // 4. Validasi Status (Canceled/Rejected/Completed gak boleh reschedule)
    const invalidStatuses = ['canceled', 'rejected', 'completed'];
    if (invalidStatuses.includes(booking.status)) {
      throw new BadRequestException(
        'Booking ini sudah selesai atau dibatalkan, tidak bisa di-reschedule.',
      );
    }

    // 5. Cek Pending Request
    const existingReq = await this.prisma.reqReschedule.findFirst({
      where: {
        bookingId: bookingId,
        status: 'pending',
      },
    });

    if (existingReq) {
      throw new BadRequestException(
        'Pengajuan reschedule untuk booking ini masih diproses.',
      );
    }

    // 6. Validasi Tanggal
    const newDateObj = new Date(dto.newDate);
    if (isNaN(newDateObj.getTime())) {
      throw new BadRequestException('Format tanggal tidak valid.');
    }

    // 7. Simpan
    return await this.prisma.$transaction(async (tx) => {
      // 1. Buat Data Request Reschedule
      const newReq = await tx.reqReschedule.create({
        data: {
          bookingId: bookingId,
          oldDate: booking.schedule?.startTime || null, // Pastikan variabel booking sudah di-define diatas
          newDate: new Date(dto.newDate),
          alasan: dto.alasan,
          status: 'pending',
        },
      });

      // 2. OTOMATIS Buat Log Pertama
      await tx.reqRescheduleLog.create({
        data: {
          rescheduleId: newReq.id,
          oldStatus: null,
          newStatus: 'pending',
          catatan: 'Permintaan reschedule berhasil dibuat.',
        },
      });

      return newReq;
    });
  }

  // --- 3. GET STATUS (Untuk Halaman Status Reschedule) ---
  async getRescheduleLogs(userId: number, bookingId: number) {
    // 1. Validasi Kepemilikan Booking (Security)
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      select: { userId: true }, // Kita cuma butuh cek userId-nya
    });

    // Cek apakah booking ada
    if (!booking) {
      throw new NotFoundException(
        `Booking dengan ID ${bookingId} tidak ditemukan.`,
      );
    }

    // Cek apakah user yang request adalah pemilik booking
    if (booking.userId !== userId) {
      throw new ForbiddenException(
        'Akses Ditolak: Anda tidak berhak melihat log booking ini.',
      );
    }

    // 2. Cari Request Reschedule TERBARU dari booking ini
    // (Log biasanya nempel di request reschedule yg spesifik)
    const latestRequest = await this.prisma.reqReschedule.findFirst({
      where: { bookingId: bookingId },
      orderBy: { createdAt: 'desc' }, // Ambil yang paling baru
    });

    // Jika belum pernah request reschedule, return kosong
    if (!latestRequest) {
      return [];
    }

    // 3. Ambil LOGS dari request tersebut
    const logs = await this.prisma.reqRescheduleLog.findMany({
      where: {
        rescheduleId: latestRequest.id,
      },
      orderBy: {
        createdAt: 'desc', // Urutkan dari yang paling baru (Timeline style)
      },
      select: {
        id: true,
        oldStatus: true,
        newStatus: true,
        catatan: true,
        createdAt: true,
      },
    });

    return logs;
  }

  // --- LOGIC ADMIN: UPDATE STATUS RESCHEDULE ---
  async updateStatusByAdmin(
    rescheduleId: number,
    dto: UpdateRescheduleStatusDto,
  ) {
    // 1. Cari Request
    const request = await this.prisma.reqReschedule.findUnique({
      where: { id: rescheduleId },
      include: {
        booking: {
          include: { schedule: true },
        },
      },
    });

    if (!request) throw new NotFoundException('Request tidak ditemukan');
    if (request.status !== 'pending')
      throw new BadRequestException('Request sudah diproses');

    // 2. TRANSACTION (Update semua atau batalkan semua)
    return await this.prisma.$transaction(async (tx) => {
      // A. Update Status Request di tabel ReqReschedule
      const updatedReq = await tx.reqReschedule.update({
        where: { id: rescheduleId },
        data: { status: dto.status },
      });

      // B. Buat Log History
      await tx.reqRescheduleLog.create({
        data: {
          rescheduleId: rescheduleId,
          oldStatus: 'pending',
          newStatus: dto.status,
          catatan: dto.catatan || `Permintaan di-${dto.status} oleh Admin.`,
        },
      });

      // C. JIKA APPROVED: Update Jadwal di DB
      if (dto.status === 'approved') {
        const newStartTime = new Date(request.newDate!);

        // C.1 Hitung Durasi (Biar durasi sesi foto tetap sama)
        // Misal durasi aslinya 2 jam, maka jadwal baru juga harus 2 jam
        const oldSchedule = request.booking.schedule;
        let duration = 60 * 60 * 1000; // Default 1 jam (in ms)

        if (oldSchedule) {
          duration =
            oldSchedule.endTime.getTime() - oldSchedule.startTime.getTime();
        }

        const newEndTime = new Date(newStartTime.getTime() + duration);

        // --- [UPDATE 1] Tabel BookingSchedule (Penting untuk Logic Availability) ---
        await tx.bookingSchedule.update({
          where: { bookingId: request.bookingId },
          data: {
            startTime: newStartTime,
            endTime: newEndTime,
            tanggalBooking: newStartTime,
          },
        });

        // --- [UPDATE 2] Tabel Kalender (Penting untuk Visual Dashboard) ---
        // Kita cek dulu apakah ada data kalender untuk booking ini
        // Menggunakan updateMany jaga-jaga kalau bookingId di Kalender tidak unique

        // Konversi Jam untuk field String (sesuai schema Kalender: startTime String)
        // Note: Sesuaikan +7 jam timezone jika server UTC
        const jamMulai = newStartTime.toISOString().substring(11, 16); // Ambil "09:00"
        const jamSelesai = newEndTime.toISOString().substring(11, 16); // Ambil "11:00"

        await tx.kalender.updateMany({
          where: { bookingId: request.bookingId },
          data: {
            tanggal: newStartTime, // Update Tanggal
            startTime: jamMulai, // Update Jam String
            endTime: jamSelesai, // Update Jam String
            // Optional: Update title/deskripsi jika ada info "Rescheduled"
            title: `Rescheduled: ${request.booking.bookingNumber || 'Booking'}`,
          },
        });
      }

      return updatedReq;
    });
  }

  async getAllReschedules(status?: ReqRescheduleStatus) {
    const whereCondition = status ? { status: status } : {};
    return await this.prisma.reqReschedule.findMany({
      where: whereCondition,
      orderBy: { createdAt: 'desc' },
      select: {
        // 👇 PENTING: HAPUS KOMENTAR DISINI AGAR ID DIKIRIM
        id: true, // ✅ INI WAJIB ADA
        bookingId: true, // ✅ INI JUGA SEBAIKNYA ADA (Opsional tapi berguna)

        oldDate: true,
        newDate: true,
        alasan: true,
        status: true,
        createdAt: true,

        // Data Nama client (Intip Tabel Sebelah)
        booking: {
          select: {
            bookingNumber: true,
            client: {
              select: {
                clientName: true,
              },
            },
          },
        },
      },
    });
  }

  async findOne(id: number) {
    // 👇 Ubah 'rescheduleLog' menjadi 'reqReschedule' (sesuai schema/kode sebelumnya)
    return this.prisma.reqReschedule.findUnique({
      where: { id },
      include: {
        booking: {
          include: {
            client: true,
            layanan: true,
            lokasi: true,
          },
        },
      },
    });
  }
}
