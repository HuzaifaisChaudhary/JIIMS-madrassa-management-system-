import { PrismaClient } from '@prisma/client';

export class ResultService {
  constructor(private prisma: PrismaClient) {}

  async getByStudent(studentId: string) {
    return this.prisma.result.findMany({
      where: { studentId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getByClass(classId: string, examType?: string) {
    const where: any = { classId };
    if (examType) where.examType = examType;

    return this.prisma.result.findMany({
      where,
      include: { student: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(data: {
    studentId: string;
    examType: string;
    classId: string;
    className: string;
    totalMarks: number;
    obtainedMarks: number;
    remarks?: string;
    hijriMonth?: string;
    hijriYear?: number;
  }) {
    const percentage = (data.obtainedMarks / data.totalMarks) * 100;

    return this.prisma.$transaction(async (tx) => {
      const result = await tx.result.create({
        data: {
          ...data,
          percentage: Math.round(percentage * 100) / 100,
        },
      });

      const student = await tx.student.findUnique({ where: { id: data.studentId } });

      await tx.activityLog.create({
        data: {
          action: 'RESULT_ADDED',
          module: 'RESULT',
          details: `Result added for "${student?.nameUrdu}" — ${data.examType}: ${data.obtainedMarks}/${data.totalMarks}`,
        },
      });

      return result;
    });
  }

  async createBulk(
    records: Array<{
      studentId: string;
      examType: string;
      classId: string;
      className?: string;
      totalMarks: number;
      obtainedMarks: number;
      remarks?: string;
      examDate?: string;
    }>
  ) {
    return this.prisma.$transaction(async (tx) => {
      const results = [];

      for (const record of records) {
        const percentage = record.totalMarks > 0
          ? Math.round((record.obtainedMarks / record.totalMarks) * 10000) / 100
          : 0;

        // Look up class name if not provided
        let className = record.className || '';
        if (!className && record.classId) {
          const cls = await tx.class.findUnique({ where: { id: record.classId } });
          className = cls?.name || '';
        }

        const result = await tx.result.create({
          data: {
            studentId: record.studentId,
            examType: record.examType,
            classId: record.classId,
            className: className,
            totalMarks: Number(record.totalMarks),
            obtainedMarks: Number(record.obtainedMarks),
            percentage: percentage,
            remarks: record.remarks || null,
            gregDate: record.examDate ? new Date(record.examDate) : new Date(),
          },
        });
        results.push(result);
      }

      await tx.activityLog.create({
        data: {
          action: 'RESULTS_BULK_ADDED',
          module: 'RESULT',
          details: `Results added for ${records.length} students (${records[0]?.examType})`,
        },
      });

      return results;
    });
  }

  async update(id: string, data: { totalMarks?: number; obtainedMarks?: number; remarks?: string; gregDate?: string }) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.result.findUnique({ where: { id } });
      if (!existing) throw new Error('Result not found');

      const total = data.totalMarks ?? existing.totalMarks;
      const obtained = data.obtainedMarks ?? existing.obtainedMarks;
      const percentage = total > 0 ? Math.round((obtained / total) * 10000) / 100 : 0;

      const updateData: any = { percentage };
      if (data.totalMarks !== undefined) updateData.totalMarks = Number(data.totalMarks);
      if (data.obtainedMarks !== undefined) updateData.obtainedMarks = Number(data.obtainedMarks);
      if (data.remarks !== undefined) updateData.remarks = data.remarks || null;
      if (data.gregDate) updateData.gregDate = new Date(data.gregDate);

      const updated = await tx.result.update({
        where: { id },
        data: updateData,
      });

      await tx.activityLog.create({
        data: {
          action: 'RESULT_UPDATED',
          module: 'RESULT',
          details: `Result ${id} updated`,
        },
      });

      return updated;
    });
  }

  async delete(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.result.findUnique({
        where: { id },
        include: { student: true },
      });
      if (!result) throw new Error('Result not found');

      await tx.result.delete({ where: { id } });

      await tx.activityLog.create({
        data: {
          action: 'RESULT_DELETED',
          module: 'RESULT',
          details: `Result deleted for "${result.student.nameUrdu}" — ${result.examType}`,
        },
      });

      return { success: true };
    });
  }
}
