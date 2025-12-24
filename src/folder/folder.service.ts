import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service';
import { CreateFolderDto } from './dto/create-folder.dto';

@Injectable()
export class FolderService {
  constructor(private prisma: PrismaService) {}

  // --- MANUAL CREATE FOLDER (WITH SUB-FOLDERS) ---
  async createManual(dto: CreateFolderDto) {
    const { bookingId } = dto;

    // 1. Cek Data Booking
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        client: true,
        folder: true, // Cek apakah folder root sudah ada
      },
    });

    if (!booking) {
      throw new NotFoundException(
        `Booking dengan ID ${bookingId} tidak ditemukan`,
      );
    }

    // 2. Validasi: Folder Root sudah ada?
    if (booking.folder) {
      throw new BadRequestException(
        `Folder utama untuk Booking ${booking.bookingNumber} sudah ada: "${booking.folder.nama}"`,
      );
    }

    // 3. Persiapkan Nama Folder Utama (ROOT)
    // Format: "NO_BOOKING - NAMA_CLIENT"
    const clientName = booking.client?.clientName ?? 'Client';
    const rootFolderName = `${booking.bookingNumber} - ${clientName}`;
    const rootPath = `https://drive.google.com/drive/folders/MANUAL-${booking.bookingNumber}`; // Ganti dengan logika API GDrive nanti

    // 4. Eksekusi Transaction (Root + Sub-Folders)
    return this.prisma.$transaction(async (tx) => {
      // A. Create ROOT FOLDER
      const rootFolder = await tx.folder.create({
        data: {
          bookingId: bookingId, // Link ke Booking cuma ada di Root
          nama: rootFolderName,
          path: rootPath,
          parentId: null, // Root tidak punya bapak
        },
      });

      // B. Create SUB-FOLDERS (Anak)
      // Tentukan struktur folder standar kamu disini
      const subFoldersList = [
        { name: '01 - Mentahan (RAW)', suffix: 'RAW' },
        { name: '02 - Edited (Final)', suffix: 'FINAL' },
        { name: '03 - Selection (Pilihan)', suffix: 'SELECT' },
      ];

      // Loop buat folder anak
      for (const sub of subFoldersList) {
        await tx.folder.create({
          data: {
            bookingId: null, // Sub-folder jangan dikasih bookingId (karena unique), biarkan null
            parentId: rootFolder.id, // 🔥 INI PENTING: Link ke ID Bapaknya
            nama: sub.name,
            path: `${rootPath}/${sub.suffix}`, // Simulasi path sub-folder
          },
        });
      }

      // C. Catat Log
      await tx.bookingLog.create({
        data: {
          bookingId: bookingId,
          oldStatus: booking.status,
          newStatus: booking.status,
          catatan: `Admin: Folder manual dibuat beserta ${subFoldersList.length} sub-folder.`,
        },
      });

      // Return data root folder yang baru dibuat
      return rootFolder;
    });
  }

  async createSubFolder(parentId: number, nama: string) {
    // 1. Cek apakah Parent Folder ada
    const parentFolder = await this.prisma.folder.findUnique({
      where: { id: parentId },
    });

    if (!parentFolder) {
      throw new NotFoundException(
        `Folder induk dengan ID ${parentId} tidak ditemukan.`,
      );
    }

    // 2. Buat Path Baru (Simulasi append path)
    // Jika integrasi GDrive asli, logic upload GDrive ada di sini.
    // Untuk database saja:
    const newPath = `${parentFolder.path}/${nama}`;

    // 3. Simpan ke Database
    return this.prisma.folder.create({
      data: {
        nama: nama,
        path: newPath,
        parentId: parentId,
        bookingId: null, // Sub-folder tidak perlu bookingId (karena sudah link ke parent)
      },
    });
  }

  // --- GET ALL FOLDERS ---
  async findAll() {
    return this.prisma.folder.findMany({
      where: {
        parentId: null, // HANYA TAMPILKAN FOLDER UTAMA (Bapaknya)
      },
      include: {
        booking: {
          select: { bookingNumber: true, status: true },
        },
        children: true, // Sertakan daftar anak-anaknya (Sub-folders)
        hasilFoto: true, // Foto di root (kalau ada)
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // --- GET ONE FOLDER (DETAIL) ---
  async findOne(folderId: number, reqUserId: number, reqUserRole: string) {
    const folder = await this.prisma.folder.findUnique({
      where: { id: folderId },
      include: {
        booking: {
          include: { client: true }, // Untuk info client
        },
        // Include Parent untuk jaga-jaga kalau ini Sub-folder
        parent: {
          include: { booking: true },
        },
        children: {
          include: {
            hasilFoto: true,
          },
        },
        hasilFoto: true,
      },
    });

    if (!folder) throw new NotFoundException('Folder tidak ditemukan');

    // --- VALIDASI KEPEMILIKAN (SECURITY CHECK) ---
    // Jika yang request bukan Admin, kita cek pemiliknya
    if (reqUserRole !== 'admin') {
      let ownerId: number | undefined;

      // Skenario 1: Ini adalah Root Folder (punya booking langsung)
      if (folder.booking) {
        ownerId = folder.booking.userId;
      }
      // Skenario 2: Ini adalah Sub-Folder (booking null, cek bapaknya)
      else if (folder.parent && folder.parent.booking) {
        ownerId = folder.parent.booking.userId;
      }

      // Cek apakah User ID di token == Pemilik Booking
      if (ownerId !== reqUserId) {
        throw new ForbiddenException(
          'Akses Ditolak. Folder ini bukan milik Anda.',
        );
      }
    }

    return folder;
  }

  // --- GET FOLDERS BY USER (Untuk Client) ---
  async findAllByUser(userId: number) {
    return this.prisma.folder.findMany({
      where: {
        // 1. Filter: Hanya folder milik User ini
        booking: {
          userId: userId,
        },
        // 2. Filter: Hanya ambil Root Folder (Bapaknya), anak-anaknya masuk di include
        parentId: null,
      },
      include: {
        // Sertakan info Booking biar user tau ini folder apa (misal: "Prewedding Package")
        booking: {
          select: {
            bookingNumber: true,
            status: true,
            layanan: { select: { nama: true } }, // Nama Paket
            konsep: { select: { judul: true } }, // Nama Konsep
          },
        },
        // Sertakan sub-folder (Mentahan, Edited)
        children: {
          select: {
            id: true,
            nama: true,
            path: true,
            // Jika ingin menampilkan preview foto di subfolder:
            hasilFoto: { take: 1, select: { thumbnailUrl: true } },
          },
        },
        // Foto di root folder (jika ada)
        hasilFoto: {
          take: 1, // Ambil 1 aja buat cover/thumbnail album
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' }, // Folder terbaru di atas
    });
  }
}
