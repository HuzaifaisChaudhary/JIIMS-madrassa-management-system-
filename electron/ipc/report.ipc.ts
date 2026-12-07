import { ipcMain, dialog, shell } from 'electron';
import { PrismaClient } from '@prisma/client';
import path from 'path';
import fs from 'fs';
import { attachClass, attachClasses, attachAssignmentClasses, departmentType } from '../services/relations';

/** Roll numbers in real data contain stray tabs/spaces; compare numerically when possible. */
function compareRoll(a?: string | null, b?: string | null) {
  const x = (a || '').trim();
  const y = (b || '').trim();
  const nx = Number(x);
  const ny = Number(y);
  if (x !== '' && y !== '' && !isNaN(nx) && !isNaN(ny)) return nx - ny;
  return x.localeCompare(y);
}

/** Sort students by department (Hifz first), then class name, then roll number. */
function sortByClassThenRoll(students: any[]) {
  const deptRank = (s: any) => (departmentType(s.class) === 'HIFZ' ? 0 : departmentType(s.class) === 'DARS' ? 1 : 2);
  return [...students].sort((a, b) =>
    deptRank(a) - deptRank(b) ||
    (a.class?.name || '').localeCompare(b.class?.name || '') ||
    compareRoll(a.rollNo, b.rollNo)
  );
}

/** Most recent leavers first; undated records after dated ones. */
function sortByLeavingDate(students: any[]) {
  return [...students].sort((a: any, b: any) => {
    const da = a.completedDate ? new Date(a.completedDate).getTime() : -Infinity;
    const db = b.completedDate ? new Date(b.completedDate).getTime() : -Infinity;
    return (db - da) || compareRoll(a.rollNo, b.rollNo);
  });
}

/**
 * Name of the class each student was last in. A student keeps their class
 * when marked Completed/Partially Completed, so this is normally their own
 * class. Only if that class no longer exists is the stored history used:
 * the latest promotion's target class, then the class saved on their latest
 * result. Nothing is guessed beyond these records.
 */
async function attachLastClassName(prisma: PrismaClient, students: any[]) {
  const missing = students.filter((s) => !s.class).map((s) => s.id);
  const fromHistory = new Map<string, string>();
  if (missing.length > 0) {
    const [promotions, results] = await Promise.all([
      prisma.promotion.findMany({ where: { studentId: { in: missing } }, orderBy: { promotedAt: 'desc' } }),
      prisma.result.findMany({ where: { studentId: { in: missing } }, orderBy: { gregDate: 'desc' }, select: { studentId: true, className: true } }),
    ]);
    for (const p of promotions) if (p.toClassName && !fromHistory.has(p.studentId)) fromHistory.set(p.studentId, p.toClassName);
    for (const r of results) if (r.className && !fromHistory.has(r.studentId)) fromHistory.set(r.studentId, r.className);
  }
  return students.map((s) => ({ ...s, lastClassName: s.class?.name ?? fromHistory.get(s.id) ?? null }));
}

export function registerReportIPC(prisma: PrismaClient, paths: any) {

  // Generate student report - returns data for client-side printing
  ipcMain.handle('report:generateStudent', async (_, studentId, language) => {
    try {
      const student = await attachClass(
        prisma,
        await prisma.student.findUnique({
          where: { id: studentId },
          include: { results: { orderBy: { createdAt: 'desc' } } },
        }),
        true
      );
      if (!student) throw new Error('Student not found');

      const attendance = await prisma.attendance.findMany({
        where: { studentId },
        orderBy: { gregDate: 'desc' },
      });

      const settings = await prisma.settings.findMany();
      const settingsMap: Record<string, string> = {};
      settings.forEach((s) => { settingsMap[s.key] = s.value; });

      return {
        success: true,
        data: { student, attendance, settings: settingsMap, language },
      };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  // Attendance report for a class
  ipcMain.handle('report:generateAttendance', async (_, classId, month, year) => {
    try {
      const cls = await prisma.class.findUnique({
        where: { id: classId },
        include: { parent: true, teachers: { include: { teacher: true } } },
      });
      if (!cls) throw new Error('Class not found');

      const records = await prisma.attendance.findMany({
        where: { student: { classId, isDeleted: false, status: 'ACTIVE' }, hijriMonth: month, hijriYear: Number(year) },
        include: { student: true },
        orderBy: [{ hijriDay: 'asc' }, { student: { rollNo: 'asc' } }],
      });

      return { success: true, data: { class: cls, records, month, year } };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  // Result report for a class
  ipcMain.handle('report:generateResult', async (_, classId, examType) => {
    try {
      const cls = await prisma.class.findUnique({
        where: { id: classId },
        include: { parent: true },
      });
      if (!cls) throw new Error('Class not found');

      const results = await prisma.result.findMany({
        where: { classId, examType },
        include: { student: true },
        orderBy: { percentage: 'desc' },
      });

      return { success: true, data: { class: cls, results, examType } };
    } catch (e: any) { return { success: false, error: e.message }; }
  });

  // Generic report generator
  ipcMain.handle('report:generate', async (_, options) => {
    try {
      const settings = await prisma.settings.findMany();
      const settingsMap: Record<string, string> = {};
      settings.forEach((s) => { settingsMap[s.key] = s.value; });

      let reportData: any = { settings: settingsMap, language: options.language, generatedAt: new Date().toISOString() };

      switch (options.type) {
        // Current enrolment (ACTIVE only). 'student-list' is the previous
        // name of this report and is kept so older callers still work.
        case 'student-list':
        case 'student-general': {
          const rows = await prisma.student.findMany({
            where: { isDeleted: false, status: 'ACTIVE' },
          });
          reportData.students = sortByClassThenRoll(await attachClasses(prisma, rows, true));
          reportData.title = 'Active Students';
          break;
        }
        // Alumni: every non-active status actually stored (Completed,
        // Partially Completed — whose date is the leaving date — and any other
        // leaving status). Records are only read, never modified.
        case 'student-historical': {
          const rows = await prisma.student.findMany({
            where: { isDeleted: false, status: { not: 'ACTIVE' } },
          });
          const students = await attachLastClassName(prisma, await attachClasses(prisma, rows, true));
          reportData.students = sortByLeavingDate(students);
          reportData.title = 'Completed / Partially Completed / Left Students';
          break;
        }
        case 'worker-list': {
          const workers = await prisma.worker.findMany({ where: { isDeleted: false } });
          // Names in real data carry stray tabs/spaces; sort on the visible name.
          reportData.workers = [...workers].sort((a, b) => (a.name || '').trim().localeCompare((b.name || '').trim(), 'ur'));
          reportData.title = 'Workers / Non-Teaching Staff';
          break;
        }
        case 'teacher-list': {
          // Assignments to deleted classes made this report fail; they are
          // now skipped instead of crashing the query.
          const teachers = await prisma.teacher.findMany({
            where: { isDeleted: false },
            include: { classAssignments: true },
            orderBy: { createdAt: 'asc' },
          });
          reportData.teachers = await attachAssignmentClasses(prisma, teachers);
          reportData.title = 'Teacher List';
          break;
        }
        case 'class-summary': {
          const classes = await prisma.class.findMany({
            include: {
              parent: true,
              _count: { select: { students: { where: { isDeleted: false, status: 'ACTIVE' } } } },
              teachers: { include: { teacher: true } },
            },
          });
          reportData.classes = classes;
          reportData.title = 'Class Summary';
          break;
        }
        // One class only. filters.group = 'active' (default) lists current
        // students; 'completed' lists the students who completed fully or
        // partially while in this class. A student keeps their class when
        // their status changes, and a class cannot be deleted while any
        // student still belongs to it, so the student's class is the class
        // they completed or left from.
        case 'class-report': {
          const classId = options.filters?.classId;
          if (!classId) throw new Error('Please select a class');
          const cls = await prisma.class.findUnique({
            where: { id: classId },
            include: {
              parent: true,
              teachers: { include: { teacher: true } },
            },
          });
          if (!cls) throw new Error('Class not found');
          const completed = options.filters?.group === 'completed';
          const students = await prisma.student.findMany({
            where: { classId, isDeleted: false, status: completed ? { not: 'ACTIVE' } : 'ACTIVE' },
          });
          reportData.class = cls;
          reportData.group = completed ? 'completed' : 'active';
          reportData.students = completed
            ? sortByLeavingDate(students)
            : [...students].sort((a, b) => compareRoll(a.rollNo, b.rollNo));
          reportData.title = `Class Report — ${cls.name} — ${completed ? 'Completed / Partially Completed' : 'Active Students'}`;
          break;
        }
        default:
          reportData.title = 'Report';
      }

      await prisma.activityLog.create({
        data: { action: 'REPORT_GENERATED', module: 'REPORT', details: `${reportData.title} generated in ${options.language}` },
      });

      return { success: true, data: reportData };
    } catch (e: any) { return { success: false, error: e.message }; }
  });
}
