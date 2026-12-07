import { ipcMain } from 'electron';
import { PrismaClient } from '@prisma/client';
import { CalendarService } from '../services/calendar.service';

export function registerHijriIPC(prisma: PrismaClient) {
  const service = new CalendarService(prisma);

  ipcMain.handle('hijri:getCurrentDate', async () => {
    try { return { success: true, data: await service.getCurrentDate() }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('hijri:setMonthDays', async (_, monthNumber, year, days) => {
    try { return { success: true, data: await service.setMonthDays(monthNumber, year, days) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('hijri:getMonths', async (_, year) => {
    try { return { success: true, data: await service.getMonths(year) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('hijri:advanceMonth', async () => {
    try { return { success: true, data: await service.advanceMonth() }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('hijri:setCurrentDate', async (_, day, month, year) => {
    try { return { success: true, data: await service.setCurrentDate(day, month, year) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });
}
