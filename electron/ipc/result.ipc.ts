import { ipcMain } from 'electron';
import { PrismaClient } from '@prisma/client';
import { ResultService } from '../services/result.service';

export function registerResultIPC(prisma: PrismaClient) {
  const service = new ResultService(prisma);

  ipcMain.handle('result:getByStudent', async (_, studentId) => {
    try { return { success: true, data: await service.getByStudent(studentId) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('result:getByClass', async (_, classId, examType) => {
    try { return { success: true, data: await service.getByClass(classId, examType) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('result:create', async (_, data) => {
    try { return { success: true, data: await service.create(data) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('result:createBulk', async (_, records) => {
    try { return { success: true, data: await service.createBulk(records) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('result:update', async (_, id, data) => {
    try { return { success: true, data: await service.update(id, data) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('result:delete', async (_, id) => {
    try { return { success: true, data: await service.delete(id) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });
}
