import { ipcMain } from 'electron';
import { PrismaClient } from '@prisma/client';
import { loadClassMap, departmentType } from '../services/relations';

/**
 * Split currently enrolled students by department using the class →
 * department relationship stored in the database (not class names).
 */
async function countActiveByDepartment(prisma: PrismaClient) {
  const rows = await prisma.student.findMany({
    where: { isDeleted: false, status: 'ACTIVE' },
    select: { classId: true },
  });
  const classMap = await loadClassMap(prisma, rows.map((r) => r.classId), true);
  let hifz = 0;
  let dars = 0;
  let unassigned = 0;
  for (const r of rows) {
    const type = departmentType(classMap.get(r.classId));
    if (type === 'HIFZ') hifz++;
    else if (type === 'DARS') dars++;
    else unassigned++; // class missing or of unknown type
  }
  return { hifz, dars, unassigned };
}

export function registerDashboardIPC(prisma: PrismaClient) {
  ipcMain.handle('dashboard:getStats', async () => {
    try {
      const [
        totalStudents,
        activeStudents,
        completedStudents,
        partialStudents,
        totalTeachers,
        totalClasses,
      ] = await Promise.all([
        prisma.student.count({ where: { isDeleted: false } }),
        prisma.student.count({ where: { isDeleted: false, status: 'ACTIVE' } }),
        prisma.student.count({ where: { isDeleted: false, status: 'COMPLETED' } }),
        prisma.student.count({ where: { isDeleted: false, status: 'PARTIAL' } }),
        prisma.teacher.count({ where: { isDeleted: false } }),
        prisma.class.count({ where: { parentId: { not: null } } }),
      ]);

      const byDepartment = await countActiveByDepartment(prisma);

      // Today's attendance — use MORNING session only (primary measure)
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const todayRecords = await prisma.attendance.findMany({
        where: {
          gregDate: { gte: today, lt: tomorrow },
          OR: [{ session: 'MORNING' }, { session: 'FULL_DAY' }],
        },
      });

      // Deduplicate per student
      const latestByStudent = new Map<string, string>();
      todayRecords.forEach((r) => { latestByStudent.set(r.studentId, r.status); });
      const uniqueStudents = latestByStudent.size;
      const presentStudents = [...latestByStudent.values()].filter((s) => s === 'PRESENT').length;
      const attendancePercentage = uniqueStudents > 0 ? Math.round((presentStudents / uniqueStudents) * 100) : 0;

      // Recent backup
      const lastBackupLog = await prisma.activityLog.findFirst({
        where: { action: 'BACKUP_CREATED' },
        orderBy: { createdAt: 'desc' },
      });

      return {
        success: true,
        data: {
          totalStudents,
          activeStudents,
          completedStudents,
          partialStudents,
          totalTeachers,
          totalClasses,
          // Active-only department split; hifz + dars + unassigned === activeStudents
          hifzStudents: byDepartment.hifz,
          darsStudents: byDepartment.dars,
          unassignedStudents: byDepartment.unassigned,
          todayAttendance: attendancePercentage,
          lastBackup: lastBackupLog?.createdAt || null,
        },
      };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('dashboard:getAttendanceTrend', async (_, days = 30) => {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      startDate.setHours(0, 0, 0, 0);

      const attendance = await prisma.attendance.findMany({
        where: { gregDate: { gte: startDate } },
      });

      // Group by date
      const byDate: Record<string, { present: number; absent: number; leave: number }> = {};

      attendance.forEach((a) => {
        const dateKey = a.gregDate.toISOString().split('T')[0];
        if (!byDate[dateKey]) byDate[dateKey] = { present: 0, absent: 0, leave: 0 };
        if (a.status === 'PRESENT') byDate[dateKey].present++;
        else if (a.status === 'ABSENT') byDate[dateKey].absent++;
        else if (a.status === 'LEAVE') byDate[dateKey].leave++;
      });

      const trend = Object.entries(byDate)
        .map(([date, counts]) => ({ date, ...counts }))
        .sort((a, b) => a.date.localeCompare(b.date));

      return { success: true, data: trend };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('dashboard:getClassDistribution', async () => {
    try {
      const classes = await prisma.class.findMany({
        where: { parentId: { not: null } },
        include: { _count: { select: { students: { where: { isDeleted: false, status: 'ACTIVE' } } } } },
      });

      const distribution = classes.map((cls) => ({
        name: cls.name,
        type: cls.type,
        students: cls._count.students,
      }));

      return { success: true, data: distribution };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('dashboard:getRecentActivities', async (_, limit = 10) => {
    try {
      const activities = await prisma.activityLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: limit,
      });
      return { success: true, data: activities };
    } catch (e: any) { return { success: false, error: e.message }; }
  });
}
