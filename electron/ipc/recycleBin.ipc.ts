import { ipcMain } from 'electron';
import { PrismaClient } from '@prisma/client';

export function registerRecycleBinIPC(prisma: PrismaClient) {
  ipcMain.handle('recycleBin:getAll', async (_, type) => {
    try {
      const where: any = {};
      if (type) where.entityType = type;

      const items = await prisma.recycleBin.findMany({
        where,
        orderBy: { deletedAt: 'desc' },
      });

      return {
        success: true,
        data: items.map((item) => ({
          ...item,
          data: JSON.parse(item.data),
        })),
      };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('recycleBin:restore', async (_, id) => {
    try {
      return await prisma.$transaction(async (tx) => {
        const item = await tx.recycleBin.findUnique({ where: { id } });
        if (!item) throw new Error('Item not found in recycle bin');

        const data = JSON.parse(item.data);

        if (item.entityType === 'STUDENT') {
          await tx.student.update({
            where: { id: item.entityId },
            data: { isDeleted: false },
          });
        } else if (item.entityType === 'TEACHER') {
          await tx.teacher.update({
            where: { id: item.entityId },
            data: { isDeleted: false },
          });
        }

        // Remove from recycle bin
        await tx.recycleBin.delete({ where: { id } });

        await tx.activityLog.create({
          data: {
            action: 'RESTORED_FROM_RECYCLE_BIN',
            module: item.entityType,
            details: `${item.entityType} "${data.nameUrdu || data.name}" restored from recycle bin`,
          },
        });

        return { success: true };
      });
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('recycleBin:permanentDelete', async (_, id) => {
    try {
      return await prisma.$transaction(async (tx) => {
        const item = await tx.recycleBin.findUnique({ where: { id } });
        if (!item) throw new Error('Item not found');

        const data = JSON.parse(item.data);

        // Permanently delete the entity
        if (item.entityType === 'STUDENT') {
          // Delete related records first
          await tx.attendance.deleteMany({ where: { studentId: item.entityId } });
          await tx.result.deleteMany({ where: { studentId: item.entityId } });
          await tx.promotion.deleteMany({ where: { studentId: item.entityId } });
          await tx.student.delete({ where: { id: item.entityId } });
        } else if (item.entityType === 'TEACHER') {
          await tx.teacherAttendance.deleteMany({ where: { teacherId: item.entityId } });
          await tx.classTeacher.deleteMany({ where: { teacherId: item.entityId } });
          await tx.teacher.delete({ where: { id: item.entityId } });
        }

        await tx.recycleBin.delete({ where: { id } });

        await tx.activityLog.create({
          data: {
            action: 'PERMANENTLY_DELETED',
            module: item.entityType,
            details: `${item.entityType} "${data.nameUrdu || data.name}" permanently deleted`,
          },
        });

        return { success: true };
      });
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('recycleBin:clear', async (_, type) => {
    try {
      const where: any = {};
      if (type) where.entityType = type;

      const items = await prisma.recycleBin.findMany({ where });

      for (const item of items) {
        if (item.entityType === 'STUDENT') {
          await prisma.attendance.deleteMany({ where: { studentId: item.entityId } });
          await prisma.result.deleteMany({ where: { studentId: item.entityId } });
          await prisma.promotion.deleteMany({ where: { studentId: item.entityId } });
          await prisma.student.delete({ where: { id: item.entityId } }).catch(() => {});
        } else if (item.entityType === 'TEACHER') {
          await prisma.teacherAttendance.deleteMany({ where: { teacherId: item.entityId } });
          await prisma.classTeacher.deleteMany({ where: { teacherId: item.entityId } });
          await prisma.teacher.delete({ where: { id: item.entityId } }).catch(() => {});
        }
      }

      await prisma.recycleBin.deleteMany({ where });

      return { success: true };
    } catch (e: any) { return { success: false, error: e.message }; }
  });
}
