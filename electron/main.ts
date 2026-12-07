import { app, BrowserWindow, ipcMain, protocol, screen } from 'electron';
import path from 'path';
import fs from 'fs';
import { PrismaClient } from '@prisma/client';
import { registerStudentIPC } from './ipc/student.ipc';
import { registerTeacherIPC } from './ipc/teacher.ipc';
import { registerClassIPC } from './ipc/class.ipc';
import { registerAttendanceIPC } from './ipc/attendance.ipc';
import { registerResultIPC } from './ipc/result.ipc';
import { registerWorkerIPC } from './ipc/worker.ipc';
import { registerBackupIPC } from './ipc/backup.ipc';
import { registerReportIPC } from './ipc/report.ipc';
import { registerSettingsIPC } from './ipc/settings.ipc';
import { registerRecycleBinIPC } from './ipc/recycleBin.ipc';
import { registerActivityLogIPC } from './ipc/activityLog.ipc';
import { registerDashboardIPC } from './ipc/dashboard.ipc';
import { registerHijriIPC } from './ipc/hijri.ipc';
import { BackupService } from './services/backup.service';

// ── Paths ──────────────────────────────────────
const isDev = !app.isPackaged;
const userDataPath = app.getPath('userData');

const appDataDir = isDev ? path.resolve(__dirname, '..') : userDataPath;
const uploadsDir = path.join(appDataDir, 'uploads');
const studentsDir = path.join(uploadsDir, 'students');
const teachersDir = path.join(uploadsDir, 'teachers');
const backupsDir = path.join(appDataDir, 'backups');
const reportsDir = path.join(appDataDir, 'reports');

// Ensure directories exist
[uploadsDir, studentsDir, teachersDir, backupsDir, reportsDir].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// ── Prisma ─────────────────────────────────────
const dbPath = isDev
  ? path.resolve(__dirname, '..', 'database.db')
  : path.join(userDataPath, 'database.db');

// In production: copy template database if no database exists yet
if (!isDev) {
  // Ensure AppData directory exists
  if (!fs.existsSync(userDataPath)) {
    fs.mkdirSync(userDataPath, { recursive: true });
  }

  if (!fs.existsSync(dbPath)) {
    const templatePath = path.join(process.resourcesPath, 'template.db');
    if (fs.existsSync(templatePath)) {
      fs.copyFileSync(templatePath, dbPath);
      console.log('Template database copied to', dbPath);
    } else {
      console.error('WARNING: No template.db found at', templatePath);
    }
  }

  // Also ensure uploads/backups directories exist
  const uploadsDir = path.join(userDataPath, 'uploads');
  const backupsDir = path.join(userDataPath, 'backups');
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
  if (!fs.existsSync(path.join(uploadsDir, 'students'))) fs.mkdirSync(path.join(uploadsDir, 'students'), { recursive: true });
  if (!fs.existsSync(path.join(uploadsDir, 'teachers'))) fs.mkdirSync(path.join(uploadsDir, 'teachers'), { recursive: true });
  if (!fs.existsSync(backupsDir)) fs.mkdirSync(backupsDir, { recursive: true });
}

// Set DATABASE_URL for Prisma
process.env.DATABASE_URL = `file:${dbPath}`;

// In production, tell Prisma where to find the query engine
if (!isDev) {
  // The .prisma/client might be in app/node_modules or in resources/node_modules
  const possibleEngineDirs = [
    path.join(__dirname, '..', 'node_modules', '.prisma', 'client'),
    path.join(process.resourcesPath, 'node_modules', '.prisma', 'client'),
    path.join(process.resourcesPath, 'app', 'node_modules', '.prisma', 'client'),
  ];

  for (const dir of possibleEngineDirs) {
    try {
      if (fs.existsSync(dir)) {
        const engineFile = fs.readdirSync(dir).find((f: string) =>
          f.includes('query_engine') || f.endsWith('.dll.node') || f.endsWith('.so.node') || f.endsWith('.dylib.node')
        );
        if (engineFile) {
          process.env.PRISMA_QUERY_ENGINE_LIBRARY = path.join(dir, engineFile);
          break;
        }
      }
    } catch (e) {
      // Try next path
    }
  }
}

const prisma = new PrismaClient({
  datasources: { db: { url: `file:${dbPath}` } },
});

import { ensureDatabaseReady } from './dbInit';

// ── App Paths Object ───────────────────────────
const appPaths = {
  root: appDataDir,
  uploads: uploadsDir,
  students: studentsDir,
  teachers: teachersDir,
  backups: backupsDir,
  reports: reportsDir,
  database: dbPath,
};

// ── Window ─────────────────────────────────────
let mainWindow: BrowserWindow | null = null;

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const winWidth = Math.min(Math.max(width, 1280), 1920);
  const winHeight = Math.min(Math.max(height, 720), 1080);

  mainWindow = new BrowserWindow({
    width: winWidth,
    height: winHeight,
    minWidth: 1280,
    minHeight: 720,
    title: 'Jamia Islamia Ihya-ul-Uloom Management System',
    icon: path.join(__dirname, '../public/icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    show: false,
    backgroundColor: '#F3F4F6',
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Remove menu bar for production
  if (!isDev) {
    mainWindow.removeMenu();
  }

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ── Register all IPC handlers ──────────────────
function registerAllIPC() {
  registerStudentIPC(prisma, appPaths);
  registerTeacherIPC(prisma, appPaths);
  registerClassIPC(prisma);
  registerAttendanceIPC(prisma);
  registerResultIPC(prisma);
  registerWorkerIPC(prisma);
  registerBackupIPC(prisma, appPaths);
  registerReportIPC(prisma, appPaths);
  registerSettingsIPC(prisma);
  registerRecycleBinIPC(prisma);
  registerActivityLogIPC(prisma);
  registerDashboardIPC(prisma);
  registerHijriIPC(prisma);

  // App paths
  ipcMain.handle('app:getPaths', () => appPaths);
}

// ── Auto Backup Scheduler ──────────────────────
function scheduleAutoBackup() {
  const backupService = new BackupService(prisma, appPaths);
  const checkInterval = 60 * 1000; // check every minute

  setInterval(async () => {
    const now = new Date();
    if (now.getHours() === 20 && now.getMinutes() === 0) {
      try {
        await backupService.createBackup('auto');
        console.log('[Backup] Auto backup completed at', now.toISOString());
      } catch (err) {
        console.error('[Backup] Auto backup failed:', err);
      }
    }
  }, checkInterval);
}

// ── Protocol for local files ───────────────────
function registerLocalFileProtocol() {
  protocol.registerFileProtocol('local-file', (request, callback) => {
    const filePath = decodeURIComponent(request.url.replace('local-file://', ''));
    callback({ path: filePath });
  });
}

// ── App Lifecycle ──────────────────────────────
app.whenReady().then(async () => {
  registerLocalFileProtocol();

  // CRITICAL: Ensure database has all tables before doing anything else
  await prisma.$connect();
  await ensureDatabaseReady(prisma);

  registerAllIPC();
  createWindow();
  scheduleAutoBackup();
});

app.on('window-all-closed', async () => {
  await prisma.$disconnect();
  app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// ── Seed Default Data ──────────────────────────
async function seedDefaults(prisma: PrismaClient) {
  // Default settings
  const defaults: Record<string, string> = {
    jamiaName: 'جامعہ اسلامیہ احیاء العلوم',
    jamiaNameEn: 'Jamia Islamia Ihya-ul-Uloom',
    logo: '',
    autoBackup: 'true',
    backupTime: '20:00',
    reportLanguage: 'urdu',
    currentHijriMonth: '1',
    currentHijriYear: '1446',
    currentHijriMonthDays: '30',
  };

  for (const [key, value] of Object.entries(defaults)) {
    const existing = await prisma.settings.findUnique({ where: { key } });
    if (!existing) {
      await prisma.settings.create({ data: { key, value } });
    }
  }

  // Default Hijri months
  const hijriMonths = [
    'Muharram', 'Safar', 'Rabi ul Awal', 'Rabi us Sani',
    'Jumada ul Ula', 'Jumada us Sania', 'Rajab', 'Shaban',
    'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah',
  ];

  for (let i = 0; i < hijriMonths.length; i++) {
    const existing = await prisma.hijriMonth.findUnique({
      where: { monthNumber_year: { monthNumber: i + 1, year: 1446 } },
    });
    if (!existing) {
      await prisma.hijriMonth.create({
        data: {
          monthName: hijriMonths[i],
          monthNumber: i + 1,
          year: 1446,
          days: 30,
        },
      });
    }
  }

  // Default class departments (user adds subclasses from the Classes page)
  const classCount = await prisma.class.count();
  if (classCount === 0) {
    await prisma.class.create({
      data: { name: 'Hifz ul Quran', type: 'HIFZ' },
    });
    await prisma.class.create({
      data: { name: 'Dars-e-Nizami', type: 'DARS' },
    });
  }
}
