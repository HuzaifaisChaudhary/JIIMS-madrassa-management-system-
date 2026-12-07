import { ipcMain, dialog } from 'electron';
import { PrismaClient } from '@prisma/client';
import path from 'path';
import fs from 'fs';
import { attachClasses } from '../services/relations';

export function registerSettingsIPC(prisma: PrismaClient) {
  ipcMain.handle('settings:getAll', async () => {
    try {
      const settings = await prisma.settings.findMany();
      const map: Record<string, string> = {};
      settings.forEach((s) => { map[s.key] = s.value; });
      return { success: true, data: map };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('settings:get', async (_, key) => {
    try {
      const setting = await prisma.settings.findUnique({ where: { key } });
      return { success: true, data: setting?.value || null };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('settings:set', async (_, key, value) => {
    try {
      await prisma.settings.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });
      return { success: true };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('settings:setBulk', async (_, items: Record<string, string>) => {
    try {
      await prisma.$transaction(
        Object.entries(items).map(([key, value]) =>
          prisma.settings.upsert({
            where: { key },
            update: { value },
            create: { key, value },
          })
        )
      );

      await prisma.activityLog.create({
        data: {
          action: 'SETTINGS_UPDATED',
          module: 'SYSTEM',
          details: `Settings updated: ${Object.keys(items).join(', ')}`,
        },
      });

      return { success: true };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('settings:uploadLogo', async () => {
    try {
      const result = await dialog.showOpenDialog({
        properties: ['openFile'],
        filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'svg'] }],
      });

      if (result.canceled || !result.filePaths[0]) return { success: false, error: 'Cancelled' };

      const logoPath = result.filePaths[0];

      await prisma.settings.upsert({
        where: { key: 'logo' },
        update: { value: logoPath },
        create: { key: 'logo', value: logoPath },
      });

      return { success: true, data: logoPath };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  // Vacations
  ipcMain.handle('vacation:getAll', async () => {
    try {
      const vacations = await prisma.vacation.findMany({
        orderBy: { startDate: 'desc' },
      });
      return { success: true, data: vacations };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('vacation:create', async (_, data) => {
    try {
      // Handle both formats: { name, fromDay, fromMonth, fromYear } OR { title, startDate, endDate }
      let title = data.title || data.name || 'Untitled';
      let startDate: Date;
      let endDate: Date;

      if (data.fromDay && data.fromMonth && data.fromYear) {
        startDate = new Date(Number(data.fromYear), Number(data.fromMonth) - 1, Number(data.fromDay));
        endDate = new Date(Number(data.toYear), Number(data.toMonth) - 1, Number(data.toDay));
      } else {
        startDate = new Date(data.startDate);
        endDate = new Date(data.endDate);
      }

      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        return { success: false, error: 'Invalid date values' };
      }

      const vacation = await prisma.vacation.create({
        data: { title, startDate, endDate, reason: data.reason || null },
      });

      await prisma.activityLog.create({
        data: { action: 'VACATION_CREATED', module: 'ATTENDANCE', details: `Vacation "${title}" created` },
      });

      return { success: true, data: vacation };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('vacation:delete', async (_, id) => {
    try {
      await prisma.vacation.delete({ where: { id } });
      return { success: true };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  // File dialog
  ipcMain.handle('dialog:selectFile', async (_, options) => {
    try {
      const result = await dialog.showOpenDialog({
        properties: ['openFile'],
        filters: options?.filters || [{ name: 'All Files', extensions: ['*'] }],
      });
      if (result.canceled || !result.filePaths[0]) return { success: false, error: 'Cancelled' };
      return { success: true, data: result.filePaths[0] };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  // Global Search
  ipcMain.handle('global:search', async (_, query) => {
    try {
      if (!query || query.trim().length < 2) return { success: true, data: { students: [], teachers: [] } };

      const [students, teachers] = await Promise.all([
        prisma.student.findMany({
          where: {
            isDeleted: false,
            OR: [
              { nameUrdu: { contains: query } },
              { nameEnglish: { contains: query } },
              { fatherNameUrdu: { contains: query } },
              { admissionNo: { contains: query } },
              { rollNo: { contains: query } },
              { phone: { contains: query } },
            ],
          },
          take: 10,
        }).then((rows) => attachClasses(prisma, rows)),
        prisma.teacher.findMany({
          where: {
            isDeleted: false,
            OR: [
              { nameUrdu: { contains: query } },
              { nameEnglish: { contains: query } },
              { cnic: { contains: query } },
              { phone: { contains: query } },
            ],
          },
          take: 10,
        }),
      ]);

      return { success: true, data: { students, teachers } };
    } catch (e: any) { return { success: false, error: e.message }; }
  });
}
