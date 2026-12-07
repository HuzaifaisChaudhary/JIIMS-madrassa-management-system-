import { PrismaClient } from '@prisma/client';

export class AttendanceService {
  constructor(private prisma: PrismaClient) {}

  async getByClass(classId: string, hijriMonth: string, hijriYear: number) {
    const students = await this.prisma.student.findMany({
      where: { classId, isDeleted: false, status: 'ACTIVE' },
      orderBy: { rollNo: 'asc' },
    });

    const attendance = await this.prisma.attendance.findMany({
      where: {
        studentId: { in: students.map((s) => s.id) },
        hijriMonth,
        hijriYear,
      },
    });

    // Map attendance to students
    return students.map((student) => ({
      ...student,
      attendance: attendance.filter((a) => a.studentId === student.id),
    }));
  }

  async getByStudent(studentId: string, hijriMonth?: string, hijriYear?: number) {
    const where: any = { studentId };
    if (hijriMonth) where.hijriMonth = hijriMonth;
    if (hijriYear) where.hijriYear = hijriYear;

    return this.prisma.attendance.findMany({
      where,
      orderBy: { gregDate: 'desc' },
    });
  }

  async markBulk(
    records: Array<{
      studentId: string;
      hijriDay: number;
      hijriMonth: string;
      hijriYear: number;
      gregDate: string;
      session?: string;
      status: string;
      leaveType?: string;
      remarks?: string;
    }>
  ) {
    return this.prisma.$transaction(async (tx) => {
      const results = [];

      for (const record of records) {
        const session = record.session || 'FULL_DAY';
        const result = await tx.attendance.upsert({
          where: {
            studentId_hijriDay_hijriMonth_hijriYear_session: {
              studentId: record.studentId,
              hijriDay: record.hijriDay,
              hijriMonth: record.hijriMonth,
              hijriYear: record.hijriYear,
              session: session,
            },
          },
          update: {
            status: record.status,
            leaveType: record.leaveType || null,
            remarks: record.remarks || null,
          },
          create: {
            studentId: record.studentId,
            hijriDay: record.hijriDay,
            hijriMonth: record.hijriMonth,
            hijriYear: record.hijriYear,
            gregDate: new Date(record.gregDate),
            session: session,
            status: record.status,
            leaveType: record.leaveType || null,
            remarks: record.remarks || null,
          },
        });
        results.push(result);
      }

      await tx.activityLog.create({
        data: {
          action: 'ATTENDANCE_MARKED',
          module: 'ATTENDANCE',
          details: `Attendance marked for ${records.length} students (${records[0]?.hijriDay} ${records[0]?.hijriMonth} ${records[0]?.hijriYear})`,
        },
      });

      return results;
    });
  }

  async markSingle(data: {
    studentId: string;
    hijriDay: number;
    hijriMonth: string;
    hijriYear: number;
    gregDate: string;
    status: string;
    leaveType?: string;
    remarks?: string;
  }) {
    return this.markBulk([data]);
  }

  async getTeacherAttendance(teacherId: string, hijriMonth?: string, hijriYear?: number) {
    const where: any = { teacherId };
    if (hijriMonth) where.hijriMonth = hijriMonth;
    if (hijriYear) where.hijriYear = hijriYear;

    return this.prisma.teacherAttendance.findMany({
      where,
      orderBy: { gregDate: 'desc' },
    });
  }

  async markTeacherBulk(
    records: Array<{
      teacherId: string;
      hijriDay: number;
      hijriMonth: string;
      hijriYear: number;
      gregDate: string;
      session?: string;
      status: string;
      leaveType?: string;
      remarks?: string;
    }>
  ) {
    return this.prisma.$transaction(async (tx) => {
      const results = [];

      for (const record of records) {
        const session = record.session || 'FULL_DAY';
        const result = await tx.teacherAttendance.upsert({
          where: {
            teacherId_hijriDay_hijriMonth_hijriYear_session: {
              teacherId: record.teacherId,
              hijriDay: record.hijriDay,
              hijriMonth: record.hijriMonth,
              hijriYear: record.hijriYear,
              session: session,
            },
          },
          update: {
            status: record.status,
            leaveType: record.leaveType || null,
            remarks: record.remarks || null,
          },
          create: {
            teacherId: record.teacherId,
            hijriDay: record.hijriDay,
            hijriMonth: record.hijriMonth,
            hijriYear: record.hijriYear,
            gregDate: new Date(record.gregDate),
            session: session,
            status: record.status,
            leaveType: record.leaveType || null,
            remarks: record.remarks || null,
          },
        });
        results.push(result);
      }

      await tx.activityLog.create({
        data: {
          action: 'TEACHER_ATTENDANCE_MARKED',
          module: 'ATTENDANCE',
          details: `Teacher attendance marked for ${records.length} teachers`,
        },
      });

      return results;
    });
  }

  async getSummary(classId: string, hijriMonth: string, hijriYear: number) {
    const students = await this.prisma.student.findMany({
      where: { classId, isDeleted: false, status: 'ACTIVE' },
    });

    const attendance = await this.prisma.attendance.findMany({
      where: {
        studentId: { in: students.map((s) => s.id) },
        hijriMonth,
        hijriYear,
      },
    });

    const totalStudents = students.length;
    const present = attendance.filter((a) => a.status === 'PRESENT').length;
    const absent = attendance.filter((a) => a.status === 'ABSENT').length;
    const leave = attendance.filter((a) => a.status === 'LEAVE').length;
    const holiday = attendance.filter((a) => a.status === 'HOLIDAY').length;

    return { totalStudents, present, absent, leave, holiday, total: attendance.length };
  }

  async getTodaySummary() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const attendance = await this.prisma.attendance.findMany({
      where: {
        gregDate: { gte: today, lt: tomorrow },
      },
    });

    const totalStudents = await this.prisma.student.count({
      where: { isDeleted: false, status: 'ACTIVE' },
    });

    const present = attendance.filter((a) => a.status === 'PRESENT').length;
    const absent = attendance.filter((a) => a.status === 'ABSENT').length;
    const leave = attendance.filter((a) => a.status === 'LEAVE').length;

    const percentage = totalStudents > 0
      ? Math.round((present / totalStudents) * 100)
      : 0;

    return { totalStudents, present, absent, leave, percentage };
  }
}
