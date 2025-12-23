import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service';
import { UserFromJwt } from 'src/common/types/user-from-jwt';
import { BookingStatus, PaymentType, PaymentStatus } from '@prisma/client';
import * as ExcelJS from 'exceljs';
import { Response } from 'express';

@Injectable()
export class HistoryBookingService {
  constructor(private prisma: PrismaService) {}

  // --- A. DATA SUMMARY CARDS ---
  async getSummaryCards() {
    // 1. Hitung Total DP (Dari tabel Pembayaran)
    // Syarat: Tipe = DP, Status Bayar = Paid, dan Bookingnya tidak dicancel/reject
    const dpIncome = await this.prisma.pembayaran.aggregate({
      where: {
        tipe: 'DP', // Atau gunakan PaymentType.DP jika pakai enum
        status: 'paid', // Atau PaymentStatus.paid
        booking: {
          // Kita filter agar uang dari booking yang batal tidak dihitung (opsional)
          status: {
            notIn: [BookingStatus.canceled, BookingStatus.rejected],
          },
        },
      },
      _sum: { jumlah: true },
    });

    // 2. Hitung Total Pelunasan (Dari tabel Pembayaran)
    // Syarat: Tipe = PELUNASAN, Status Bayar = Paid
    const pelunasanIncome = await this.prisma.pembayaran.aggregate({
      where: {
        tipe: 'PELUNASAN', // Atau PaymentType.PELUNASAN
        status: 'paid',
      },
      _sum: { jumlah: true },
    });

    const totalDP = dpIncome._sum.jumlah || 0;
    const totalPelunasan = pelunasanIncome._sum.jumlah || 0;
    const totalRealIncome = totalDP + totalPelunasan;

    // 3. Hitung Rata-rata & Total Booking
    const totalBooking = await this.prisma.booking.count();
    const avgIncome = totalBooking > 0 ? totalRealIncome / totalBooking : 0;

    return {
      totalPendapatan: totalRealIncome,
      rincian: {
        dp: totalDP,
        pelunasan: totalPelunasan,
      },
      rataRataPendapatan: Math.round(avgIncome),
      totalBooking: totalBooking,
    };
  }

  // --- B. DATA CHART STATUS (Pie Chart) ---
  async getChartStatus() {
    // Grouping berdasarkan status booking
    const result = await this.prisma.booking.groupBy({
      by: ['status'],
      _count: { id: true },
    });

    // Mapping agar formatnya sesuai selera frontend
    // Hasil: [{ status: 'completed', _count: { id: 10 } }, ...]
    return result;
  }

  // --- C. DATA CHART PAKET (Bar Chart) ---
  async getChartPackages() {
    // Kita hitung layanan mana yang paling laku
    // Menggunakan groupBy pada tabel Booking (berdasarkan layananId)
    const groupings = await this.prisma.booking.groupBy({
      by: ['layananId'],
      _count: { id: true },
      orderBy: {
        _count: { id: 'desc' },
      },
      take: 5, // Ambil top 5 paket terlaris
    });

    // Karena groupBy hanya mengembalikan ID, kita perlu ambil Nama Layanannya
    // Kita lakukan mapping manual fetch nama layanan
    const formattedData = await Promise.all(
      groupings.map(async (item) => {
        const layanan = await this.prisma.layanan.findUnique({
          where: { id: item.layananId },
          select: { nama: true },
        });

        return {
          layananName: layanan?.nama || 'Unknown',
          _count: { id: item._count.id },
        };
      }),
    );

    return formattedData;
  }

  // --- D. DATA INCOME BULANAN (Area Chart) ---
  async getChartIncome(year: number) {
    // Logic: Ambil data dari tabel PEMBAYARAN (bukan booking) agar akurat sesuai uang masuk real.
    // Syarat: Status = 'paid', dan terjadi di tahun yang diminta.

    const startOfYear = new Date(`${year}-01-01T00:00:00.000Z`);
    const endOfYear = new Date(`${year}-12-31T23:59:59.999Z`);

    const transactions = await this.prisma.pembayaran.findMany({
      where: {
        status: 'paid', // Hanya yang sudah cair
        paidAt: {
          gte: startOfYear,
          lte: endOfYear,
        },
      },
      select: {
        jumlah: true,
        paidAt: true,
      },
    });

    // Inisialisasi array 12 bulan dengan nilai 0
    // Index 0 = Jan, 1 = Feb, dst.
    const monthlyIncome = new Array(12).fill(0);

    // Looping transaksi untuk dimasukkan ke bulan yang tepat
    transactions.forEach((t) => {
      if (t.paidAt) {
        const month = new Date(t.paidAt).getMonth(); // getMonth() return 0-11
        monthlyIncome[month] += Number(t.jumlah); // Pastikan dikonversi ke Number
      }
    });

    return {
      year,
      data: monthlyIncome, // Output: [1000000, 0, 500000, ...] (12 data)
    };
  }

  // --- BAGIAN 2: TABLE RIWAYAT (BAGIAN BAWAH) ---
  async getHistory(
    page: number = 1,
    limit: number = 10,
    search?: string,
    user?: UserFromJwt,
    statusFilter?: string,
    sortBy?: string,
    packageFilter?: string, // 👈 1. TERIMA PARAMETER INI
  ) {
    const skip = (page - 1) * limit;

    // --- 1. LOGIC STATUS ---
    // (Kode status filter tetap sama seperti sebelumnya)
    const defaultHistoryStatus = [
      BookingStatus.completed,
      BookingStatus.canceled,
      BookingStatus.rejected,
    ];
    let whereStatus: any = { in: defaultHistoryStatus };
    if (statusFilter && statusFilter !== 'all') {
      whereStatus = statusFilter;
    }

    // --- 2. QUERY UTAMA ---
    const whereCondition: any = {
      status: whereStatus,
    };

    // 👇 3. TAMBAHKAN LOGIC FILTER PAKET DISINI
    if (packageFilter && packageFilter !== 'all') {
      whereCondition.layanan = {
        nama: packageFilter, // Filter berdasarkan nama layanan
      };
    }

    // --- 4. LOGIC SORTING ---
    let orderBy: any = { createdAt: 'desc' };
    if (sortBy === 'oldest') orderBy = { createdAt: 'asc' };
    else if (sortBy === 'price_high')
      orderBy = { pricing: { totalAmount: 'desc' } };
    else if (sortBy === 'price_low')
      orderBy = { pricing: { totalAmount: 'asc' } };

    // --- 5. SEARCH & USER FILTER (Tetap sama) ---
    if (user && user.role !== 'admin') {
      whereCondition.userId = user.id;
    }
    if (search) {
      whereCondition.AND = {
        OR: [
          { bookingNumber: { contains: search, mode: 'insensitive' } },
          { client: { clientName: { contains: search, mode: 'insensitive' } } },
        ],
      };
    }

    // --- EKSEKUSI ---
    const [data, total] = await Promise.all([
      this.prisma.booking.findMany({
        where: whereCondition,
        skip,
        take: limit,
        orderBy: orderBy,
        include: {
          client: true,
          layanan: true, // Pastikan layanan di-include agar filter jalan
          konsep: true,
          pricing: true,
          schedule: true,
          folder: true,
        },
      }),
      this.prisma.booking.count({ where: whereCondition }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        lastPage: Math.ceil(total / limit),
      },
    };
  }

  // --- E. EXPORT DATA EXCEL ---
  async exportHistory(
    res: Response,
    search?: string,
    statusFilter?: string,
    packageFilter?: string,
    sortBy?: string,
    user?: UserFromJwt,
    startDate?: string,
    endDate?: string,
  ) {
    const whereCondition: any = {};

    // --- FILTER TANGGAL (BARU) ---
    if (startDate && endDate) {
      whereCondition.schedule = {
        tanggalBooking: {
          gte: new Date(`${startDate}T00:00:00`), // Mulai awal hari
          lte: new Date(`${endDate}T23:59:59`), // Sampai akhir hari
        },
      };
    } else if (startDate) {
      // Jika cuma isi Start Date saja
      whereCondition.schedule = {
        tanggalBooking: { gte: new Date(`${startDate}T00:00:00`) },
      };
    }
    // Filter Status
    if (statusFilter && statusFilter !== 'all') {
      whereCondition.status = statusFilter;
    }

    // Filter Paket
    if (packageFilter && packageFilter !== 'all') {
      whereCondition.layanan = { nama: packageFilter };
    }

    // Filter User
    if (user && user.role !== 'admin') {
      whereCondition.userId = user.id;
    }

    // Filter Search
    if (search) {
      whereCondition.AND = {
        OR: [
          { bookingNumber: { contains: search, mode: 'insensitive' } },
          { client: { clientName: { contains: search, mode: 'insensitive' } } },
        ],
      };
    }

    // Sorting
    let orderBy: any = { createdAt: 'desc' };
    if (sortBy === 'oldest') orderBy = { createdAt: 'asc' };
    else if (sortBy === 'price_high')
      orderBy = { pricing: { totalAmount: 'desc' } };
    else if (sortBy === 'price_low')
      orderBy = { pricing: { totalAmount: 'asc' } };

    // 2. AMBIL DATA
    const data = await this.prisma.booking.findMany({
      where: whereCondition,
      orderBy: orderBy,
      include: {
        client: true, // Relasi ke BookingClient
        layanan: true, // Relasi ke Layanan
        konsep: true, // Relasi ke Konsep
        lokasi: true, // Relasi ke BookingLokasi
        schedule: true, // Relasi ke BookingSchedule
        pricing: true, // Relasi ke BookingPricing
        pembayaran: true, // Relasi ke Pembayaran
      },
    });

    // 3. SETUP EXCEL
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Data Lengkap Booking');

    // Header Excel
    worksheet.columns = [
      { header: 'No', key: 'no', width: 5 },
      { header: 'No. Booking', key: 'bookingNumber', width: 20 },
      { header: 'Status', key: 'status', width: 15 },

      // Info Client
      { header: 'Nama Client', key: 'clientName', width: 25 },
      { header: 'Email Client', key: 'clientEmail', width: 25 },
      { header: 'No. HP', key: 'clientPhone', width: 15 },

      // Info Layanan & Konsep
      { header: 'Paket', key: 'paket', width: 20 },
      { header: 'Konsep', key: 'konsep', width: 20 },

      // Info Jadwal & Lokasi
      { header: 'Tanggal Foto', key: 'tanggal', width: 15 },
      { header: 'Jam Mulai', key: 'jamMulai', width: 12 },
      { header: 'Jam Selesai', key: 'jamSelesai', width: 12 },
      { header: 'Lokasi', key: 'lokasi', width: 30 },

      // Info Keuangan
      { header: 'Total Harga', key: 'totalAmount', width: 15 },
      { header: 'Diskon', key: 'discount', width: 15 },

      // Info Pembayaran
      { header: 'Sudah Bayar', key: 'totalPaid', width: 15 },
      { header: 'Sisa Tagihan', key: 'remaining', width: 15 },
      { header: 'Ket. Lunas', key: 'paymentStatus', width: 15 },
    ];

    // 4. ISI DATA (MAPPING)
    data.forEach((item, index) => {
      // Hitung Total Uang Masuk (Hanya yang status 'paid')
      const totalTerbayar = item.pembayaran
        .filter((p) => p.status === 'paid')
        .reduce((sum, p) => sum + Number(p.jumlah), 0);

      const totalHarga = Number(item.pricing?.totalAmount || 0);
      const sisaTagihan = totalHarga - totalTerbayar;

      worksheet.addRow({
        no: index + 1,
        bookingNumber: item.bookingNumber,
        status: item.status.toUpperCase(),

        // Client (BookingClient)
        clientName: item.client?.clientName || '-',
        clientEmail: item.client?.clientEmail || '-',
        clientPhone: item.client?.clientPhone || '-', // Schema: clientPhone

        // Paket (Layanan) & Konsep (Konsep)
        paket: item.layanan?.nama || '-',
        konsep: item.konsep?.judul || 'Belum dipilih', // Schema: judul

        // Jadwal (BookingSchedule)
        tanggal: item.schedule?.tanggalBooking
          ? new Date(item.schedule.tanggalBooking).toLocaleDateString('id-ID')
          : '-',
        jamMulai: item.schedule?.startTime
          ? new Date(item.schedule.startTime).toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
            })
          : '-', // Schema: startTime
        jamSelesai: item.schedule?.endTime
          ? new Date(item.schedule.endTime).toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
            })
          : '-', // Schema: endTime

        // Lokasi (BookingLokasi)
        lokasi: item.lokasi?.lokasi || '-', // Schema: lokasi (String Text)

        // Keuangan (BookingPricing)
        totalAmount: totalHarga,
        discount: Number(item.pricing?.discount || 0), // Schema: discount

        // Pembayaran (Hitungan Manual)
        totalPaid: totalTerbayar,
        remaining: sisaTagihan > 0 ? sisaTagihan : 0,
        paymentStatus: sisaTagihan <= 0 ? 'LUNAS' : 'BELUM',
      });
    });

    // Styling Header
    worksheet.getRow(1).font = { bold: true };

    // 5. KIRIM FILE
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=' + 'Laporan_Lengkap_Booking.xlsx',
    );

    await workbook.xlsx.write(res);
    res.end();
  }
}
