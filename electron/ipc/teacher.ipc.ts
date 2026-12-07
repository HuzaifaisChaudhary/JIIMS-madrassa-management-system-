import { ipcMain, dialog } from 'electron';
import { PrismaClient } from '@prisma/client';
import { TeacherService } from '../services/teacher.service';

export function registerTeacherIPC(prisma: PrismaClient, paths: any) {
  const service = new TeacherService(prisma, paths);

  ipcMain.handle('teacher:getAll', async (_, filters) => {
    try { return { success: true, data: await service.getAll(filters) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('teacher:getById', async (_, id) => {
    try { return { success: true, data: await service.getById(id) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('teacher:create', async (_, data) => {
    try { return { success: true, data: await service.create(data) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('teacher:update', async (_, id, data) => {
    try { return { success: true, data: await service.update(id, data) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('teacher:delete', async (_, id) => {
    try { return { success: true, data: await service.delete(id) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('teacher:search', async (_, query) => {
    try { return { success: true, data: await service.search(query) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('teacher:uploadPhoto', async (_, id, filePath) => {
    try {
      if (!filePath) {
        const result = await dialog.showOpenDialog({
          properties: ['openFile'],
          filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp'] }],
        });
        if (result.canceled || !result.filePaths[0]) return { success: false, error: 'Cancelled' };
        filePath = result.filePaths[0];
      }
      return { success: true, data: await service.uploadPhoto(id, filePath) };
    }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('teacher:count', async () => {
    try { return { success: true, data: await service.count() }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('teacher:removePhoto', async (_, id) => {
    try {
      await prisma.teacher.update({ where: { id }, data: { photo: null } });
      return { success: true };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('teacher:stats', async () => {
    try {
      const [total, hifz, dars] = await Promise.all([
        prisma.teacher.count({ where: { isDeleted: false } }),
        prisma.teacher.count({ where: { isDeleted: false, type: 'HIFZ_TEACHER' } }),
        prisma.teacher.count({ where: { isDeleted: false, type: 'DARS_TEACHER' } }),
      ]);
      return { success: true, data: { total, hifz, dars } };
    } catch (e: any) { return { success: false, error: e.message }; }
  });
}
