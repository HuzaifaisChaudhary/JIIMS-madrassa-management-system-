import { ipcMain } from 'electron';
import { PrismaClient } from '@prisma/client';

// Class strength counts currently enrolled students only. Completed, partial
// and recycle-bin students keep their classId for history but are not counted.
const ACTIVE_STUDENTS = { where: { isDeleted: false, status: 'ACTIVE' } };

export function registerClassIPC(prisma: PrismaClient) {
  ipcMain.handle('class:getAll', async () => {
    try {
      const classes = await prisma.class.findMany({
        include: {
          parent: true,
          children: { include: { _count: { select: { students: ACTIVE_STUDENTS } } } },
          _count: { select: { students: ACTIVE_STUDENTS } },
          teachers: { include: { teacher: true } },
        },
        orderBy: { name: 'asc' },
      });
      return { success: true, data: classes };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('class:getById', async (_, id) => {
    try {
      const cls = await prisma.class.findUnique({
        where: { id },
        include: {
          parent: true,
          children: true,
          students: { where: { isDeleted: false, status: 'ACTIVE' }, orderBy: { rollNo: 'asc' } },
          teachers: { include: { teacher: true } },
          _count: { select: { students: ACTIVE_STUDENTS } },
        },
      });
      return { success: true, data: cls };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('class:getSubclasses', async (_, parentId) => {
    try {
      const where: any = parentId ? { parentId } : { parentId: null };
      const classes = await prisma.class.findMany({
        where,
        include: {
          children: true,
          _count: { select: { students: ACTIVE_STUDENTS } },
          teachers: { include: { teacher: true } },
        },
        orderBy: { name: 'asc' },
      });
      return { success: true, data: classes };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('class:create', async (_, data) => {
    try {
      const cls = await prisma.$transaction(async (tx) => {
        const newClass = await tx.class.create({ data });
        await tx.activityLog.create({
          data: {
            action: 'CLASS_CREATED',
            module: 'CLASS',
            details: `Class "${data.name}" created (${data.type})`,
          },
        });
        return newClass;
      });
      return { success: true, data: cls };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('class:update', async (_, id, data) => {
    try {
      const cls = await prisma.class.update({ where: { id }, data });
      return { success: true, data: cls };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('class:delete', async (_, id) => {
    try {
      // The installed app's database has no foreign keys, so these checks are
      // the only thing preventing records that point at a missing class.
      const [studentCount, binnedCount, childCount] = await Promise.all([
        prisma.student.count({ where: { classId: id, isDeleted: false } }),
        prisma.student.count({ where: { classId: id, isDeleted: true } }),
        prisma.class.count({ where: { parentId: id } }),
      ]);
      if (studentCount > 0) {
        return { success: false, error: `Cannot delete: this class has ${studentCount} student(s). Move them to another class first.` };
      }
      if (binnedCount > 0) {
        return { success: false, error: `Cannot delete: ${binnedCount} student(s) from this class are in the Recycle Bin. Restore and move them, or delete them permanently, first.` };
      }
      if (childCount > 0) {
        return { success: false, error: `Cannot delete: this department still has ${childCount} class(es).` };
      }
      await prisma.$transaction(async (tx) => {
        const cls = await tx.class.findUnique({ where: { id } });
        // Teacher assignments belong to the class; remove them with it.
        await tx.classTeacher.deleteMany({ where: { classId: id } });
        await tx.class.delete({ where: { id } });
        await tx.activityLog.create({
          data: { action: 'CLASS_DELETED', module: 'CLASS', details: `Class "${cls?.name ?? id}" deleted` },
        });
      });
      return { success: true };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('class:assignTeacher', async (_, classId, teacherId) => {
    try {
      const assignment = await prisma.classTeacher.create({
        data: { classId, teacherId },
      });
      return { success: true, data: assignment };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  ipcMain.handle('class:removeTeacher', async (_, classId, teacherId) => {
    try {
      await prisma.classTeacher.delete({
        where: { classId_teacherId: { classId, teacherId } },
      });
      return { success: true };
    } catch (e: any) { return { success: false, error: e.message }; }
  });
}
