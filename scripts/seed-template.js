// This runs during build to seed the template database with default data
const { PrismaClient } = require('@prisma/client');
const path = require('path');

const dbPath = path.resolve(__dirname, '..', 'database.db');
process.env.DATABASE_URL = `file:${dbPath}`;

const prisma = new PrismaClient({
  datasources: { db: { url: `file:${dbPath}` } },
});

async function seed() {
  console.log('Seeding template database...');

  // Default settings
  const defaultSettings = [
    { key: 'jamiaName', value: 'Jamia Islamia Ihya-ul-Uloom' },
    { key: 'jamiaNameUrdu', value: 'جامعہ اسلامیہ احیاء العلوم' },
    { key: 'address', value: 'حاصل پور منڈی ضلع بہاولپور' },
    { key: 'phone', value: '03008984650' },
    { key: 'currentHijriDay', value: '1' },
    { key: 'currentHijriMonth', value: '1' },
    { key: 'currentHijriYear', value: '1447' },
    { key: 'currentHijriMonthDays', value: '30' },
    { key: 'lastHijriGregDate', value: new Date().toISOString().split('T')[0] },
  ];

  for (const s of defaultSettings) {
    await prisma.settings.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  // Default Hijri months
  const hijriMonths = [
    'Muharram', 'Safar', 'Rabi ul Awal', 'Rabi us Sani',
    'Jumada ul Ula', 'Jumada us Sania', 'Rajab', 'Shaban',
    'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah',
  ];

  for (let i = 0; i < 12; i++) {
    const existing = await prisma.hijriMonth.findUnique({
      where: { monthNumber_year: { monthNumber: i + 1, year: 1447 } },
    });
    if (!existing) {
      await prisma.hijriMonth.create({
        data: { monthName: hijriMonths[i], monthNumber: i + 1, year: 1447, days: 30 },
      });
    }
  }

  // Default class departments
  const classCount = await prisma.class.count();
  if (classCount === 0) {
    await prisma.class.create({ data: { name: 'Hifz ul Quran', type: 'HIFZ' } });
    await prisma.class.create({ data: { name: 'Dars-e-Nizami', type: 'DARS' } });
  }

  console.log('Template database seeded successfully');
  await prisma.$disconnect();
}

seed().catch((e) => {
  console.error('Seed error:', e);
  process.exit(1);
});
