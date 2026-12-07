import { ipcMain } from 'electron';
import { PrismaClient } from '@prisma/client';
import { WorkerService } from '../services/worker.service';

export function registerWorkerIPC(prisma: PrismaClient) {
  const service = new WorkerService(prisma);

  ipcMain.handle('worker:getAll', async (_, filters) => {
    try { return { success: true, data: await service.getAll(filters) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('worker:getById', async (_, id) => {
    try { return { success: true, data: await service.getById(id) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('worker:create', async (_, data) => {
    try { return { success: true, data: await service.create(data) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('worker:update', async (_, id, data) => {
    try { return { success: true, data: await service.update(id, data) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('worker:delete', async (_, id) => {
    try { return { success: true, data: await service.delete(id) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('worker:removePhoto', async (_, id) => {
    try { return { success: true, data: await service.removePhoto(id) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });
}
