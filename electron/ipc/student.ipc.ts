import { ipcMain, dialog } from 'electron';
import { PrismaClient } from '@prisma/client';
import { StudentService } from '../services/student.service';

export function registerStudentIPC(prisma: PrismaClient, paths: any) {
  const service = new StudentService(prisma, paths);

  ipcMain.handle('student:getAll', async (_, filters) => {
    try { return { success: true, data: await service.getAll(filters) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('student:getById', async (_, id) => {
    try { return { success: true, data: await service.getById(id) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('student:create', async (_, data) => {
    try { return { success: true, data: await service.create(data) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('student:update', async (_, id, data) => {
    try { return { success: true, data: await service.update(id, data) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('student:delete', async (_, id) => {
    try { return { success: true, data: await service.delete(id) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('student:updateStatus', async (_, id, status, data) => {
    try { return { success: true, data: await service.updateStatus(id, status, data) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('student:promote', async (_, id, toClassId, remarks) => {
    try { return { success: true, data: await service.promote(id, toClassId, remarks) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('student:search', async (_, query) => {
    try { return { success: true, data: await service.search(query) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('student:uploadPhoto', async (_, id, filePath) => {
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

  ipcMain.handle('student:getTimeline', async (_, id) => {
    try { return { success: true, data: await service.getTimeline(id) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('student:removePhoto', async (_, id) => {
    try {
      await prisma.student.update({ where: { id }, data: { photo: null } });
      return { success: true };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('student:count', async (_, filters) => {
    try { return { success: true, data: await service.count(filters) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });
}
