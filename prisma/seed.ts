import { PrismaClient, PortfolioStatus } from '@prisma/client'; // Pastikan import Enum Status

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Start seeding new Schema...');

  // --- 1. DATA PORTFOLIO ---
  // Schema: judul, deskripsi, tags, tanggal, fotoUrl, status, visibility

  const portfolioData = [
    {
      judul: 'Intimate Wedding at Bali',
      deskripsi:
        'Sebuah perayaan cinta yang hangat di pinggir pantai Bali. Mengusung konsep rustic dengan pencahayaan alami sunset yang magis.',
      tags: 'Wedding, Outdoor, Bali, Rustic', // String biasa
      tanggal: new Date('2024-09-15'),
      fotoUrl:
        'https://images.unsplash.com/photo-1606800052052-a08af7148866?auto=format&fit=crop&q=80&w=800',
      status: PortfolioStatus.publish, // Enum
      visibility: 'portfolio',
    },
    {
      judul: 'Casual Street Style Session',
      deskripsi:
        'Sesi pemotretan santai di pusat kota Jakarta. Menangkap sisi urban dan modern dari pasangan muda.',
      tags: 'Portrait, Urban, Casual, Street',
      tanggal: new Date('2024-10-02'),
      fotoUrl:
        'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&q=80&w=800',
      status: PortfolioStatus.publish,
      visibility: 'portfolio',
    },
    {
      judul: 'Golden Hour Prewedding',
      deskripsi:
        'Menangkap momen emas sebelum matahari terbenam. Warna hangat dan siluet romantis menjadi fokus utama.',
      tags: 'Prewedding, Nature, Sunset',
      tanggal: new Date('2024-08-20'),
      fotoUrl:
        'https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?auto=format&fit=crop&q=80&w=800',
      status: PortfolioStatus.publish,
      visibility: 'portfolio',
    },
    {
      judul: 'Studio Minimalist Series',
      deskripsi:
        'Konsep indoor dengan background bersih. Fokus pada ekspresi wajah dan detail outfit tanpa gangguan elemen visual lain.',
      tags: 'Indoor, Studio, Minimalist, Fashion',
      tanggal: new Date('2024-11-05'),
      fotoUrl:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=800',
      status: PortfolioStatus.publish,
      visibility: 'portfolio',
    },
    {
      judul: 'Draft Project (Hidden)',
      deskripsi:
        'Ini contoh data yang masih draft dan belum muncul di halaman public.',
      tags: 'Test, Draft',
      tanggal: new Date(),
      fotoUrl: 'https://placehold.co/600x400?text=Draft',
      status: PortfolioStatus.draft, // Status Draft
      visibility: 'portfolio',
    },
  ];

  console.log('--- Seeding Portfolio ---');
  for (const item of portfolioData) {
    await prisma.portfolio.create({ data: item });
  }
  console.log('✅ Portfolio created');

  // --- 2. DATA ABOUT US ---
  // Schema: judul, deskripsi, fotoUrl
  // Karena modelnya umum, kita bisa isi dengan "Story Perusahaan" dan "Profil Team"

  const aboutUsData = [
    {
      judul: 'Our Story: By Aviva',
      deskripsi:
        'By Aviva didirikan pada tahun 2018 dengan satu misi sederhana: mengabadikan momen yang tak terulang. Kami percaya bahwa setiap foto memiliki nyawa dan cerita di baliknya. Berawal dari hobi fotografi jalanan, kini kami berkembang menjadi tim profesional yang siap melayani kebutuhan visual Anda, mulai dari Prewedding hingga Corporate.',
      fotoUrl:
        'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&q=80&w=800', // Gambar tim rame-rame
    },
    {
      judul: 'Aviva Salsabila - Founder',
      deskripsi:
        'Sebagai lead photographer, Aviva memiliki spesialisasi dalam menangkap "candid moments". Ia percaya bahwa foto terbaik adalah foto yang jujur dan tidak dibuat-buat.',
      fotoUrl:
        'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=400',
    },
    {
      judul: 'Raka Adhitama - Senior Videographer',
      deskripsi:
        'Raka bertanggung jawab atas departemen visual gerak. Dengan pengalaman 5 tahun di industri film pendek, ia membawa nuansa sinematik ke dalam setiap video wedding.',
      fotoUrl:
        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=400',
    },
  ];

  console.log('--- Seeding About Us ---');
  for (const item of aboutUsData) {
    await prisma.aboutUs.create({ data: item });
  }
  console.log('✅ About Us created');

  const layananData = [
    {
      nama: 'Basic Package',
      kategori: 'Prewedding', // atau 'Personal'
      harga: 1000000,
      deskripsi:
        '1 konsep pemotretan. Cocok untuk sesi personal, profil, atau kebutuhan konten ringan. Durasi singkat dengan hasil foto berkualitas. Hemat namun tetap profesional.',
      isActive: true,
    },
    {
      nama: 'Standard Package',
      kategori: 'Prewedding',
      harga: 1500000,
      deskripsi:
        '2 konsep pemotretan. Ideal untuk prewedding kasual atau foto keluarga kecil. Variasi gaya dan lokasi yang lebih beragam. Waktu pemotretan lebih fleksibel.',
      isActive: true,
    },
    {
      nama: 'Premium Package',
      kategori: 'Engagement',
      harga: 3000000,
      deskripsi:
        '3 konsep pemotretan. Memberikan keleluasaan eksplorasi gaya dan tema. Dapat dilakukan di lokasi berbeda sesuai kebutuhan. Direkomendasikan untuk fashion, couple, atau campaign.',
      isActive: true,
    },
    {
      nama: 'Exclusive Package',
      kategori: 'Wedding',
      harga: 5000000,
      deskripsi:
        '4 konsep atau lebih dalam satu sesi proyek. Full service dengan pendampingan tim kreatif By Aviva. Penyesuaian total mulai dari konsep, wardrobe, hingga lokasi. Dirancang untuk hasil visual profesional dan eksklusif.',
      isActive: true,
    },
  ];

  console.log('--- Seeding Layanan ---');
  for (const item of layananData) {
    const layanan = await prisma.layanan.create({ data: item });
    console.log(`✅ Created Layanan: ${layanan.nama}`);
  }

  // --- 2. DATA KONSEP (SHOOT CONCEPTS) ---
  // Sesuai gambar UI: Kategori Indoor & Outdoor
  const konsepData = [
    // INDOOR
    {
      judul: 'Studio Elegance',
      kategori: 'Indoor',
      harga: 1000000,
      deskripsi:
        'Nuansa clean dan berkelas dengan pencahayaan profesional. Cocok untuk portrait, fashion, atau corporate profile. Pencahayaan lembut, latar bersih dan elegan, pose klasik.',
      fotoUrl:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400', // Gambar contoh wanita
      isActive: true,
    },
    {
      judul: 'Modern Aesthetic',
      kategori: 'Indoor',
      harga: 1500000,
      deskripsi:
        'Konsep editorial dengan sentuhan modern dan dinamis. Ideal untuk personal branding atau katalog fashion. Tone modern, minimalistik, perpaduan elemen dekor yang elegan.',
      fotoUrl:
        'https://images.unsplash.com/photo-1520333789090-1afc82db536a?auto=format&fit=crop&q=80&w=400',
      isActive: true,
    },
    {
      judul: 'Classic Minimalist',
      kategori: 'Indoor',
      harga: 1000000,
      deskripsi:
        'Gaya sederhana namun elegan dengan tone lembut alami. Menonjolkan ekspresi dan detail pribadi Anda. Latar studio netral dengan pose lembut.',
      fotoUrl:
        'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=400',
      isActive: true,
    },
    {
      judul: 'Vintage Glow',
      kategori: 'Indoor',
      harga: 2000000,
      deskripsi:
        'Nuansa retro dan artistik dengan warna hangat dan lembut. Cocok untuk konsep nostalgia atau editorial bergaya klasik. Cahaya kuning lembut, sedikit grainy look.',
      fotoUrl:
        'https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?auto=format&fit=crop&q=80&w=400',
      isActive: true,
    },

    // OUTDOOR
    {
      judul: 'Beach Glow',
      kategori: 'Outdoor',
      harga: 1000000,
      deskripsi:
        'Suasana santai dan romantis di tepi pantai. Ideal untuk prewedding atau momen kasual penuh tawa. Cahaya golden hour (jam 5-6 sore). Warna lembut pastel.',
      fotoUrl:
        'https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?auto=format&fit=crop&q=80&w=400', // Pantai
      isActive: true,
    },
    {
      judul: 'Rustic Garden',
      kategori: 'Outdoor',
      harga: 1500000,
      deskripsi:
        'Tema taman alami dengan tone lembut dan hangat. Memberi kesan tenang, romantis, dan natural. Warna hijau, kuning lembut, pencahayaan alami.',
      fotoUrl:
        'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&q=80&w=400', // Taman/Wedding
      isActive: true,
    },
    {
      judul: 'Urban Street',
      kategori: 'Outdoor',
      harga: 1000000,
      deskripsi:
        'Gaya ekspresif dan modern di tengah suasana kota. Menonjolkan karakter kuat dan sisi artistik. Lokasi jalan kota, café, gedung bertingkat. Tone kontras tinggi.',
      fotoUrl:
        'https://images.unsplash.com/photo-1485230405346-71acb9518d9c?auto=format&fit=crop&q=80&w=400', // Kota
      isActive: true,
    },
    {
      judul: 'Golden Hour',
      kategori: 'Outdoor',
      harga: 2000000,
      deskripsi:
        'Pemotretan di bawah cahaya senja yang lembut dan dramatis. Cocok untuk konsep cinematic dan penuh emosi. Background ilalang atau padang rumput.',
      fotoUrl:
        'https://images.unsplash.com/photo-1474552226712-ac0f0961a954?auto=format&fit=crop&q=80&w=400', // Sunset
      isActive: true,
    },
  ];

  console.log('--- Seeding Konsep ---');
  for (const item of konsepData) {
    const konsep = await prisma.konsep.create({ data: item });
    console.log(`✅ Created Konsep: ${konsep.judul}`);
  }

  console.log('🏁 Seeding finished successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
