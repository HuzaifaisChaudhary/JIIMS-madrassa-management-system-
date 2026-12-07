import { ipcMain } from 'electron';
import { PrismaClient } from '@prisma/client';
import { AttendanceService } from '../services/attendance.service';

export function registerAttendanceIPC(prisma: PrismaClient) {
  const service = new AttendanceService(prisma);

  ipcMain.handle('attendance:getByClass', async (_, classId, hijriMonth, hijriYear) => {
    try { return { success: true, data: await service.getByClass(classId, hijriMonth, hijriYear) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('attendance:getByStudent', async (_, studentId, hijriMonth, hijriYear) => {
    try { return { success: true, data: await service.getByStudent(studentId, hijriMonth, hijriYear) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('attendance:markBulk', async (_, records) => {
    try { return { success: true, data: await service.markBulk(records) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('attendance:markSingle', async (_, data) => {
    try { return { success: true, data: await service.markSingle(data) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('attendance:getTeacher', async (_, teacherId, hijriMonth, hijriYear) => {
    try { return { success: true, data: await service.getTeacherAttendance(teacherId, hijriMonth, hijriYear) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('attendance:markTeacherBulk', async (_, records) => {
    try { return { success: true, data: await service.markTeacherBulk(records) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('attendance:getSummary', async (_, classId, hijriMonth, hijriYear) => {
    try { return { success: true, data: await service.getSummary(classId, hijriMonth, hijriYear) }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('attendance:getTodaySummary', async () => {
    try { return { success: true, data: await service.getTodaySummary() }; }
    catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('attendance:getTeacherByMonth', async (_, hijriMonth, hijriYear) => {
    try {
      const records = await prisma.teacherAttendance.findMany({
        where: { hijriMonth: String(hijriMonth), hijriYear: Number(hijriYear) },
        include: { teacher: true },
        orderBy: [{ hijriDay: 'asc' }],
      });
      return { success: true, data: records };
    } catch (e: any) { return { success: false, error: e.message }; }
  });
}
