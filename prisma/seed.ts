// import { PrismaClient, PortfolioStatus } from '@prisma/client';
// import * as bcrypt from 'bcrypt';
// // Pastikan package bcrypt sudah terinstal: npm install bcrypt

// const prisma = new PrismaClient();

// // Fungsi bantuan untuk konversi harga dari jutaan (Mio)
// const convertPrice = (mio: number): number => mio * 1000000;

// async function main() {
//   console.log('🚀 Start seeding ALL Master Data...');

//   // --- 1. Seed Roles & Admin User (Data Master) ---
//   // const roles = [{ name: 'admin' }, { name: 'user' }];

//   // for (const role of roles) {
//   //   await prisma.role.upsert({
//   //     where: { name: role.name },
//   //     update: {},
//   //     create: role,
//   //   });
//   // }

//   // const adminRole = await prisma.role.findUnique({ where: { name: 'admin' } });

//   // if (!adminRole) {
//   //   throw new Error('Admin role not found. Cannot create admin user.');
//   // }

//   // const hashedPassword = await bcrypt.hash('admin123', 10);

//   // await prisma.user.upsert({
//   //   where: { email: 'admin@byaviva.co' },
//   //   update: {},
//   //   create: {
//   //     email: 'admin@byaviva.co',
//   //     password: hashedPassword,
//   //     name: 'Byaviva Super Admin',
//   //     isActive: true,
//   //     roleId: adminRole.id,
//   //   },
//   // });
//   // console.log('✅ Roles and Admin User seeded.');

//   // --- 2. Seed KONSEP and LAYANAN (DARI PDF BYAVIVA) ---
//   // Kita ulangi seeding Konsep dan Layanan dari PDF agar pasti terisi.
//   const konsepData = [
//     {
//       judul: 'Couple Session',
//       deskripsi: 'Paket untuk sesi pasangan.',
//       kode: 'CS',
//       layanan: [
//         {
//           nama: '1. Stroll with You',
//           deskripsi: 'Termasuk 1-2 lokasi foto.',
//           kode: 'CS001',
//           harga: convertPrice(2.5),
//           isActive: true,
//         },
//         {
//           nama: '2. After Dusk',
//           deskripsi: 'Termasuk 3 lokasi foto.',
//           kode: 'CS002',
//           harga: convertPrice(3.2),
//           isActive: true,
//         },
//       ],
//     },
//     {
//       judul: '"nuansa" (Candid Wedding)',
//       deskripsi: 'Paket untuk candid wedding.',
//       kode: 'NW',
//       layanan: [
//         {
//           nama: '1. Close',
//           deskripsi: 'Termasuk 1 fotografer.',
//           kode: 'NW001',
//           harga: convertPrice(3.4),
//           isActive: true,
//         },
//         {
//           nama: '2. Closer',
//           deskripsi: 'Termasuk 1 fotografer dan album.',
//           kode: 'NW002',
//           harga: convertPrice(4.0),
//           isActive: true,
//         },
//       ],
//     },
//     {
//       judul: 'Engagement Day',
//       deskripsi: 'Sesi khusus untuk hari pertunangan.',
//       kode: 'ED',
//       layanan: [
//         {
//           nama: 'Engagement Day Package',
//           deskripsi: '2 fotografer, semua file.',
//           kode: 'ED001',
//           harga: convertPrice(2.5),
//           isActive: true,
//         },
//       ],
//     },
//     {
//       judul: 'Family Portrait',
//       deskripsi: 'Sesi foto keluarga.',
//       kode: 'FP',
//       layanan: [
//         {
//           nama: 'Family Portrait Package',
//           deskripsi: 'Sesi 1-3 jam, album.',
//           kode: 'FP001',
//           harga: convertPrice(1.7),
//           isActive: true,
//         },
//       ],
//     },
//     {
//       judul: 'Birthdays',
//       deskripsi: 'Sesi dokumentasi acara ulang tahun.',
//       kode: 'BD',
//       layanan: [
//         {
//           nama: 'Birthday Package',
//           deskripsi: '1 fotografer, sesi 1-3 jam.',
//           kode: 'BD001',
//           harga: convertPrice(1.7),
//           isActive: true,
//         },
//       ],
//     },
//   ];

//   for (const konsep of konsepData) {
//     const createdKonsep = await prisma.konsep.upsert({
//       where: { kode: konsep.kode },
//       update: {},
//       create: {
//         judul: konsep.judul,
//         deskripsi: konsep.deskripsi,
//         kode: konsep.kode,
//       },
//     });

//     for (const layanan of konsep.layanan) {
//       await prisma.layanan.upsert({
//         where: { kode: layanan.kode },
//         update: { ...layanan, konsepId: createdKonsep.id },
//         create: { ...layanan, konsepId: createdKonsep.id },
//       });
//     }
//   }
//   console.log('✅ Konsep and Layanan seeded (from PDF).');

//   // --- 3. Seed PORTFOLIO (DATA DARI TEMPLATE ANDA) ---
//   const portfolioData = [
//     {
//       judul: 'Intimate Wedding at Bali',
//       deskripsi:
//         'Sebuah perayaan cinta yang hangat di pinggir pantai Bali. Mengusung konsep rustic dengan pencahayaan alami sunset yang magis.',
//       tags: 'Wedding, Outdoor, Bali, Rustic',
//       tanggal: new Date('2024-09-15'),
//       fotoUrl:
//         'https://images.unsplash.com/photo-1606800052052-a08af7148866?auto=format&fit=crop&q=80&w=800',
//       status: PortfolioStatus.publish,
//       visibility: 'portfolio',
//     },
//     {
//       judul: 'Casual Street Style Session',
//       deskripsi:
//         'Sesi pemotretan santai di pusat kota Jakarta. Menangkap sisi urban dan modern dari pasangan muda.',
//       tags: 'Portrait, Urban, Casual, Street',
//       tanggal: new Date('2024-10-02'),
//       fotoUrl:
//         'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&q=80&w=800',
//       status: PortfolioStatus.publish,
//       visibility: 'portfolio',
//     },
//     {
//       judul: 'Draft Project (Hidden)',
//       deskripsi:
//         'Ini contoh data yang masih draft dan belum muncul di halaman public.',
//       tags: 'Test, Draft',
//       tanggal: new Date(),
//       fotoUrl: 'https://placehold.co/600x400?text=Draft',
//       status: PortfolioStatus.draft,
//       visibility: 'portfolio',
//     },
//   ];

//   for (const item of portfolioData) {
//     await prisma.portfolio.create({ data: item });
//   }
//   console.log('✅ Portfolio created.');

//   // --- 4. Seed ABOUT US (DATA DARI TEMPLATE ANDA) ---
//   const aboutUsData = [
//     {
//       judul: 'Our Story: By Aviva',
//       deskripsi:
//         'By Aviva didirikan pada tahun 2018 dengan satu misi sederhana: mengabadikan momen yang tak terulang. Kami percaya bahwa setiap foto memiliki nyawa dan cerita di baliknya.',
//       fotoUrl:
//         'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&q=80&w=800',
//     },
//     {
//       judul: 'Aviva Salsabila - Founder',
//       deskripsi:
//         'Sebagai lead photographer, Aviva memiliki spesialisasi dalam menangkap "candid moments". Ia percaya bahwa foto terbaik adalah foto yang jujur dan tidak dibuat-buat.',
//       fotoUrl:
//         'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=400',
//     },
//   ];

//   for (const item of aboutUsData) {
//     await prisma.aboutUs.create({ data: item });
//   }
//   console.log('✅ About Us created.');

//   console.log('🏁 Seeding finished successfully. All tables filled.');
// }

// main()
//   .catch((e) => {
//     console.error(e);
//     process.exit(1);
//   })
//   .finally(async () => {
//     await prisma.$disconnect();
//   });
