import { ipcMain, dialog } from 'electron';
import { PrismaClient } from '@prisma/client';
import { BackupService } from '../services/backup.service';

export function registerBackupIPC(prisma: PrismaClient, paths: any) {
  const service = new BackupService(prisma, paths);

  ipcMain.handle('backup:create', async () => {
    try { return { success: true, data: await service.createBackup('manual') }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('backup:restore', async (_, backupPath) => {
    try { return { success: true, data: await service.restore(backupPath) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('backup:getList', async () => {
    try { return { success: true, data: await service.getList() }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('backup:delete', async (_, backupPath) => {
    try { return { success: true, data: await service.deleteBackup(backupPath) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('backup:selectFile', async () => {
    try {
      const result = await dialog.showOpenDialog({
        properties: ['openFile'],
        filters: [{ name: 'Backup Files', extensions: ['zip'] }],
      });
      if (result.canceled || !result.filePaths[0]) return { success: false, error: 'Cancelled' };
      return { success: true, data: result.filePaths[0] };
    }
    catch (e: any) { return { success: false, error: e.message }; }
  });
}
