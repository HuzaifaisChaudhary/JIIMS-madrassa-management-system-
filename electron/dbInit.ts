import { PrismaClient } from '@prisma/client';

// All tables with CREATE IF NOT EXISTS — safe to run every startup
const TABLES = [
`CREATE TABLE IF NOT EXISTS "Settings" ("id" TEXT NOT NULL PRIMARY KEY, "key" TEXT NOT NULL, "value" TEXT NOT NULL, "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
`CREATE TABLE IF NOT EXISTS "Class" ("id" TEXT NOT NULL PRIMARY KEY, "name" TEXT NOT NULL, "type" TEXT NOT NULL, "parentId" TEXT, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
`CREATE TABLE IF NOT EXISTS "Student" ("id" TEXT NOT NULL PRIMARY KEY, "admissionNo" TEXT NOT NULL, "rollNo" TEXT NOT NULL, "nameUrdu" TEXT NOT NULL, "nameEnglish" TEXT, "fatherNameUrdu" TEXT NOT NULL, "fatherNameEng" TEXT, "phone" TEXT, "address" TEXT, "photo" TEXT, "remarks" TEXT, "admissionDateGreg" TEXT, "admissionDateHijriDay" INTEGER, "admissionDateHijriMonth" INTEGER, "admissionDateHijriYear" INTEGER, "status" TEXT NOT NULL DEFAULT 'ACTIVE', "completedDate" TEXT, "completedRemarks" TEXT, "completedDateHijriDay" INTEGER, "completedDateHijriMonth" INTEGER, "completedDateHijriYear" INTEGER, "partialReason" TEXT, "partialStage" TEXT, "classId" TEXT NOT NULL, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "isDeleted" BOOLEAN NOT NULL DEFAULT 0)`,
`CREATE TABLE IF NOT EXISTS "Teacher" ("id" TEXT NOT NULL PRIMARY KEY, "nameUrdu" TEXT NOT NULL, "nameEnglish" TEXT, "cnic" TEXT NOT NULL, "phone" TEXT, "address" TEXT, "photo" TEXT, "subjects" TEXT, "type" TEXT NOT NULL, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "isDeleted" BOOLEAN NOT NULL DEFAULT 0)`,
`CREATE TABLE IF NOT EXISTS "Worker" ("id" TEXT NOT NULL PRIMARY KEY, "name" TEXT NOT NULL, "phone" TEXT, "cnic" TEXT, "address" TEXT, "photo" TEXT, "designation" TEXT, "joiningDate" TEXT, "remarks" TEXT, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "isDeleted" BOOLEAN NOT NULL DEFAULT 0)`,
`CREATE TABLE IF NOT EXISTS "ClassTeacher" ("id" TEXT NOT NULL PRIMARY KEY, "classId" TEXT NOT NULL, "teacherId" TEXT NOT NULL, "assignedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
`CREATE TABLE IF NOT EXISTS "Attendance" ("id" TEXT NOT NULL PRIMARY KEY, "studentId" TEXT NOT NULL, "hijriDay" INTEGER NOT NULL, "hijriMonth" TEXT NOT NULL, "hijriYear" INTEGER NOT NULL, "gregDate" DATETIME NOT NULL, "session" TEXT NOT NULL DEFAULT 'FULL_DAY', "status" TEXT NOT NULL, "leaveType" TEXT, "remarks" TEXT, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
`CREATE TABLE IF NOT EXISTS "TeacherAttendance" ("id" TEXT NOT NULL PRIMARY KEY, "teacherId" TEXT NOT NULL, "hijriDay" INTEGER NOT NULL, "hijriMonth" TEXT NOT NULL, "hijriYear" INTEGER NOT NULL, "gregDate" DATETIME NOT NULL, "session" TEXT NOT NULL DEFAULT 'FULL_DAY', "status" TEXT NOT NULL, "leaveType" TEXT, "remarks" TEXT, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
`CREATE TABLE IF NOT EXISTS "Result" ("id" TEXT NOT NULL PRIMARY KEY, "studentId" TEXT NOT NULL, "examType" TEXT NOT NULL, "classId" TEXT NOT NULL, "className" TEXT NOT NULL, "totalMarks" INTEGER NOT NULL, "obtainedMarks" INTEGER NOT NULL, "percentage" REAL NOT NULL, "remarks" TEXT, "hijriMonth" TEXT, "hijriYear" INTEGER, "gregDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
`CREATE TABLE IF NOT EXISTS "Promotion" ("id" TEXT NOT NULL PRIMARY KEY, "studentId" TEXT NOT NULL, "fromClassId" TEXT NOT NULL, "fromClassName" TEXT NOT NULL, "toClassId" TEXT NOT NULL, "toClassName" TEXT NOT NULL, "promotedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "remarks" TEXT)`,
`CREATE TABLE IF NOT EXISTS "Vacation" ("id" TEXT NOT NULL PRIMARY KEY, "title" TEXT NOT NULL, "startDate" DATETIME NOT NULL, "endDate" DATETIME NOT NULL, "reason" TEXT, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
`CREATE TABLE IF NOT EXISTS "ActivityLog" ("id" TEXT NOT NULL PRIMARY KEY, "action" TEXT NOT NULL, "module" TEXT NOT NULL, "details" TEXT NOT NULL, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
`CREATE TABLE IF NOT EXISTS "RecycleBin" ("id" TEXT NOT NULL PRIMARY KEY, "entityType" TEXT NOT NULL, "entityId" TEXT NOT NULL, "data" TEXT NOT NULL, "deletedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
`CREATE TABLE IF NOT EXISTS "HijriMonth" ("id" TEXT NOT NULL PRIMARY KEY, "monthName" TEXT NOT NULL, "monthNumber" INTEGER NOT NULL, "year" INTEGER NOT NULL, "days" INTEGER NOT NULL)`,
];

const INDEXES = [
`CREATE UNIQUE INDEX IF NOT EXISTS "Settings_key_key" ON "Settings"("key")`,
`CREATE UNIQUE INDEX IF NOT EXISTS "Student_admissionNo_key" ON "Student"("admissionNo")`,
`CREATE UNIQUE INDEX IF NOT EXISTS "ClassTeacher_uk" ON "ClassTeacher"("classId", "teacherId")`,
`CREATE UNIQUE INDEX IF NOT EXISTS "HijriMonth_uk" ON "HijriMonth"("monthNumber", "year")`,
`CREATE INDEX IF NOT EXISTS "Worker_designation_idx" ON "Worker"("designation")`,
];

// Migration: add new columns to existing tables (safe — checks column existence first)
const MIGRATIONS = [
  // Attendance sessions
  { table: 'Attendance', column: 'session', sql: `ALTER TABLE "Attendance" ADD COLUMN "session" TEXT NOT NULL DEFAULT 'FULL_DAY'` },
  { table: 'Attendance', column: 'leaveType', sql: `ALTER TABLE "Attendance" ADD COLUMN "leaveType" TEXT` },
  { table: 'Attendance', column: 'remarks', sql: `ALTER TABLE "Attendance" ADD COLUMN "remarks" TEXT` },
  { table: 'TeacherAttendance', column: 'session', sql: `ALTER TABLE "TeacherAttendance" ADD COLUMN "session" TEXT NOT NULL DEFAULT 'FULL_DAY'` },
  { table: 'TeacherAttendance', column: 'leaveType', sql: `ALTER TABLE "TeacherAttendance" ADD COLUMN "leaveType" TEXT` },
  { table: 'TeacherAttendance', column: 'remarks', sql: `ALTER TABLE "TeacherAttendance" ADD COLUMN "remarks" TEXT` },
  // Student admission dates
  { table: 'Student', column: 'admissionDateGreg', sql: `ALTER TABLE "Student" ADD COLUMN "admissionDateGreg" TEXT` },
  { table: 'Student', column: 'admissionDateHijriDay', sql: `ALTER TABLE "Student" ADD COLUMN "admissionDateHijriDay" INTEGER` },
  { table: 'Student', column: 'admissionDateHijriMonth', sql: `ALTER TABLE "Student" ADD COLUMN "admissionDateHijriMonth" INTEGER` },
  { table: 'Student', column: 'admissionDateHijriYear', sql: `ALTER TABLE "Student" ADD COLUMN "admissionDateHijriYear" INTEGER` },
  // Student completion fields
  { table: 'Student', column: 'completedDate', sql: `ALTER TABLE "Student" ADD COLUMN "completedDate" TEXT` },
  { table: 'Student', column: 'completedRemarks', sql: `ALTER TABLE "Student" ADD COLUMN "completedRemarks" TEXT` },
  { table: 'Student', column: 'completedDateHijriDay', sql: `ALTER TABLE "Student" ADD COLUMN "completedDateHijriDay" INTEGER` },
  { table: 'Student', column: 'completedDateHijriMonth', sql: `ALTER TABLE "Student" ADD COLUMN "completedDateHijriMonth" INTEGER` },
  { table: 'Student', column: 'completedDateHijriYear', sql: `ALTER TABLE "Student" ADD COLUMN "completedDateHijriYear" INTEGER` },
  { table: 'Student', column: 'partialReason', sql: `ALTER TABLE "Student" ADD COLUMN "partialReason" TEXT` },
  { table: 'Student', column: 'partialStage', sql: `ALTER TABLE "Student" ADD COLUMN "partialStage" TEXT` },
  { table: 'Student', column: 'photo', sql: `ALTER TABLE "Student" ADD COLUMN "photo" TEXT` },
  { table: 'Student', column: 'remarks', sql: `ALTER TABLE "Student" ADD COLUMN "remarks" TEXT` },
  { table: 'Student', column: 'isDeleted', sql: `ALTER TABLE "Student" ADD COLUMN "isDeleted" BOOLEAN NOT NULL DEFAULT 0` },
  // Teacher fields
  { table: 'Teacher', column: 'photo', sql: `ALTER TABLE "Teacher" ADD COLUMN "photo" TEXT` },
  { table: 'Teacher', column: 'subjects', sql: `ALTER TABLE "Teacher" ADD COLUMN "subjects" TEXT` },
  { table: 'Teacher', column: 'address', sql: `ALTER TABLE "Teacher" ADD COLUMN "address" TEXT` },
  { table: 'Teacher', column: 'isDeleted', sql: `ALTER TABLE "Teacher" ADD COLUMN "isDeleted" BOOLEAN NOT NULL DEFAULT 0` },
  // Result fields
  { table: 'Result', column: 'className', sql: `ALTER TABLE "Result" ADD COLUMN "className" TEXT NOT NULL DEFAULT ''` },
  { table: 'Result', column: 'gregDate', sql: `ALTER TABLE "Result" ADD COLUMN "gregDate" DATETIME DEFAULT CURRENT_TIMESTAMP` },
  { table: 'Result', column: 'remarks', sql: `ALTER TABLE "Result" ADD COLUMN "remarks" TEXT` },
];

async function columnExists(prisma: PrismaClient, table: string, column: string): Promise<boolean> {
  try {
    const cols: any[] = await prisma.$queryRawUnsafe(`PRAGMA table_info("${table}")`);
    return cols.some((c: any) => c.name === column);
  } catch { return false; }
}

export async function ensureDatabaseReady(prisma: PrismaClient) {
  console.log('[DB] Initializing database...');

  // 1. Create all tables (IF NOT EXISTS — safe)
  for (const sql of TABLES) {
    try { await prisma.$executeRawUnsafe(sql); } catch (e: any) {
      console.warn('[DB] Table:', e.message?.substring(0, 60));
    }
  }

  // 2. Run migrations — add new columns to existing tables
  for (const m of MIGRATIONS) {
    const exists = await columnExists(prisma, m.table, m.column);
    if (!exists) {
      try {
        await prisma.$executeRawUnsafe(m.sql);
        console.log(`[DB] Migration: Added ${m.column} to ${m.table}`);
      } catch (e: any) {
        console.warn(`[DB] Migration skip: ${m.column} on ${m.table} — ${e.message?.substring(0, 60)}`);
      }
    }
  }

  // 3. Update attendance unique indexes to include session
  // Drop old indexes and create new ones that include session
  try {
    await prisma.$executeRawUnsafe(`DROP INDEX IF EXISTS "Attendance_studentId_hijriDay_hijriMonth_hijriYear_key"`);
    await prisma.$executeRawUnsafe(`DROP INDEX IF EXISTS "Attendance_uk"`);
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "Attendance_session_uk" ON "Attendance"("studentId", "hijriDay", "hijriMonth", "hijriYear", "session")`);
  } catch {}
  try {
    await prisma.$executeRawUnsafe(`DROP INDEX IF EXISTS "TeacherAttendance_teacherId_hijriDay_hijriMonth_hijriYear_key"`);
    await prisma.$executeRawUnsafe(`DROP INDEX IF EXISTS "TeacherAttendance_uk"`);
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "TeacherAttendance_session_uk" ON "TeacherAttendance"("teacherId", "hijriDay", "hijriMonth", "hijriYear", "session")`);
  } catch {}

  // 4. Create other indexes
  for (const sql of INDEXES) {
    try { await prisma.$executeRawUnsafe(sql); } catch {}
  }

  // 5. Seed defaults if database is empty
  try {
    const r: any[] = await prisma.$queryRawUnsafe('SELECT count(*) as c FROM "Settings"');
    if (!r[0]?.c || r[0].c === 0) await seedDefaults(prisma);
  } catch { try { await seedDefaults(prisma); } catch {} }

  console.log('[DB] Database ready');
}

async function seedDefaults(prisma: PrismaClient) {
  console.log('[DB] Seeding defaults...');
  const s: [string, string][] = [
    ['jamiaName','Jamia Islamia Ihya-ul-Uloom'],['jamiaNameUrdu','جامعہ اسلامیہ احیاء العلوم'],
    ['address','حاصل پور منڈی ضلع بہاولپور'],['phone','03008984650'],
    ['currentHijriDay','1'],['currentHijriMonth','1'],['currentHijriYear','1447'],
    ['currentHijriMonthDays','30'],['lastHijriGregDate',new Date().toISOString().split('T')[0]],
  ];
  for (const [k,v] of s) { try { await prisma.settings.create({data:{key:k,value:v}}); } catch {} }

  const m = ['Muharram','Safar','Rabi ul Awal','Rabi us Sani','Jumada ul Ula','Jumada us Sania','Rajab','Shaban','Ramadan','Shawwal','Dhul Qadah','Dhul Hijjah'];
  for (let i=0;i<12;i++) { try { await prisma.hijriMonth.create({data:{monthName:m[i],monthNumber:i+1,year:1447,days:30}}); } catch {} }

  try {
    const c = await prisma.class.count();
    if (c === 0) {
      await prisma.class.create({data:{name:'Hifz ul Quran',type:'HIFZ'}});
      await prisma.class.create({data:{name:'Dars-e-Nizami',type:'DARS'}});
    }
  } catch {}
  console.log('[DB] Defaults seeded');
}
