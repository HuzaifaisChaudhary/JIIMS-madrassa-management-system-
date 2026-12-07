import { ipcMain } from 'electron';
import { PrismaClient } from '@prisma/client';
import { LogService } from '../services/log.service';

export function registerActivityLogIPC(prisma: PrismaClient) {
  const service = new LogService(prisma);

  ipcMain.handle('activityLog:getAll', async (_, filters) => {
    try { return { success: true, data: await service.getAll(filters) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('activityLog:getRecent', async (_, limit) => {
    try { return { success: true, data: await service.getRecent(limit) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });
}
