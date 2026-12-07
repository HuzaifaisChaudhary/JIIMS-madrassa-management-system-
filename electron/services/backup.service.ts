import { PrismaClient } from '@prisma/client';
import path from 'path';
import fs from 'fs';
import archiver from 'archiver';
import { ensureDatabaseReady } from '../dbInit';

export class BackupService {
  constructor(
    private prisma: PrismaClient,
    private paths: {
      root: string;
      backups: string;
      database: string;
      uploads: string;
    }
  ) {}

  async createBackup(type: 'manual' | 'auto' = 'manual') {
    const now = new Date();
    const timestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const fileName = `backup_${type}_${timestamp}.zip`;
    const backupPath = path.join(this.paths.backups, fileName);

    return new Promise<string>(async (resolve, reject) => {
      const output = fs.createWriteStream(backupPath);
      const archive = archiver('zip', { zlib: { level: 9 } });

      output.on('close', async () => {
        // Log activity
        await this.prisma.activityLog.create({
          data: {
            action: 'BACKUP_CREATED',
            module: 'BACKUP',
            details: `${type === 'auto' ? 'Automatic' : 'Manual'} backup created: ${fileName}`,
          },
        });

        // Cleanup old backups (keep last 30)
        await this.cleanupOldBackups();

        resolve(backupPath);
      });

      archive.on('error', (err: Error) => reject(err));
      archive.pipe(output);

      // Add database file
      if (fs.existsSync(this.paths.database)) {
        archive.file(this.paths.database, { name: 'database.db' });
      }

      // Add uploads directory
      if (fs.existsSync(this.paths.uploads)) {
        archive.directory(this.paths.uploads, 'uploads');
      }

      // Add settings as JSON
      const settings = await this.prisma.settings.findMany();
      archive.append(JSON.stringify(settings, null, 2), { name: 'settings.json' });

      await archive.finalize();
    });
  }

  async restore(backupPath: string) {
    const unzipper = require('unzipper');

    // Extract backup to temp directory
    const tempDir = path.join(this.paths.backups, '_restore_temp');
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true });
    }
    fs.mkdirSync(tempDir, { recursive: true });

    await new Promise<void>((resolve, reject) => {
      fs.createReadStream(backupPath)
        .pipe(unzipper.Extract({ path: tempDir }))
        .on('close', resolve)
        .on('error', reject);
    });

    // Disconnect Prisma before replacing database
    await this.prisma.$disconnect();

    // Copy database
    const backupDb = path.join(tempDir, 'database.db');
    if (fs.existsSync(backupDb)) {
      fs.copyFileSync(backupDb, this.paths.database);
    }

    // Copy uploads
    const backupUploads = path.join(tempDir, 'uploads');
    if (fs.existsSync(backupUploads)) {
      fs.cpSync(backupUploads, this.paths.uploads, { recursive: true });
    }

    // Cleanup temp
    fs.rmSync(tempDir, { recursive: true });

    // Reconnect Prisma
    await this.prisma.$connect();

    // CRITICAL: Re-run schema migrations on the restored database.
    // Old backups have older schemas — this adds any missing columns
    // without touching existing data.
    await ensureDatabaseReady(this.prisma);

    return { success: true };
  }

  async getList() {
    if (!fs.existsSync(this.paths.backups)) return [];

    const files = fs.readdirSync(this.paths.backups);
    return files
      .filter((f) => f.endsWith('.zip') && f.startsWith('backup_'))
      .map((f) => {
        const stats = fs.statSync(path.join(this.paths.backups, f));
        return {
          name: f,
          path: path.join(this.paths.backups, f),
          size: stats.size,
          createdAt: stats.mtime,
          type: f.includes('auto') ? 'auto' : 'manual',
        };
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async deleteBackup(backupPath: string) {
    if (fs.existsSync(backupPath)) {
      fs.unlinkSync(backupPath);
    }
    return { success: true };
  }

  private async cleanupOldBackups() {
    const backups = await this.getList();
    if (backups.length > 30) {
      const toDelete = backups.slice(30);
      for (const backup of toDelete) {
        if (fs.existsSync(backup.path)) {
          fs.unlinkSync(backup.path);
        }
      }
    }
  }
}
