import { PrismaClient } from '@prisma/client';
import path from 'path';
import fs from 'fs';
import { attachClass, attachClasses } from './relations';

export class StudentService {
  constructor(
    private prisma: PrismaClient,
    private paths: { students: string }
  ) {}

  async getAll(filters?: {
    classId?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const where: any = { isDeleted: false };
    if (filters?.classId) where.classId = filters.classId;
    if (filters?.status) where.status = filters.status;
    if (filters?.search) {
      where.OR = [
        { nameUrdu: { contains: filters.search } },
        { nameEnglish: { contains: filters.search } },
        { fatherNameUrdu: { contains: filters.search } },
        { admissionNo: { contains: filters.search } },
        { rollNo: { contains: filters.search } },
        { phone: { contains: filters.search } },
      ];
    }

    // Return every matching record unless the caller explicitly asks for a
    // page. (Previously this defaulted to 100, which silently hid all older
    // students because no caller ever passed a limit.)
    const limit = filters?.limit && filters.limit > 0 ? filters.limit : undefined;
    const page = limit && filters?.page && filters.page > 0 ? filters.page : 1;

    const [rows, total] = await Promise.all([
      this.prisma.student.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        ...(limit ? { skip: (page - 1) * limit, take: limit } : {}),
      }),
      this.prisma.student.count({ where }),
    ]);

    // Attach classes separately so a student whose class was deleted shows
    // with class = null instead of crashing the whole list.
    const students = await attachClasses(this.prisma, rows);

    return { students, total, page, limit: limit ?? total };
  }

  async getById(id: string) {
    const student = await this.prisma.student.findUnique({
      where: { id },
      include: {
        promotions: { orderBy: { promotedAt: 'desc' } },
        results: { orderBy: { createdAt: 'desc' } },
      },
    });
    return attachClass(this.prisma, student, true);
  }

  async create(data: {
    admissionNo: string;
    rollNo: string;
    nameUrdu: string;
    nameEnglish?: string;
    fatherNameUrdu: string;
    fatherNameEng?: string;
    phone?: string;
    address?: string;
    remarks?: string;
    classId: string;
    photo?: string | null;
    admissionDateGreg?: string;
    admissionDateHijriDay?: number | string | null;
    admissionDateHijriMonth?: number | string | null;
    admissionDateHijriYear?: number | string | null;
  }) {
    const student = await this.prisma.$transaction(async (tx) => {
      // Check unique admission number
      const existing = await tx.student.findUnique({
        where: { admissionNo: data.admissionNo },
      });
      if (existing) throw new Error('Admission number already exists');

      // Check unique roll number within class
      const existingRoll = await tx.student.findFirst({
        where: {
          rollNo: data.rollNo,
          classId: data.classId,
          isDeleted: false,
        },
      });
      if (existingRoll) throw new Error('Roll number already exists in this class');

      // Build create data, only including admission fields if the columns exist
      const createData: any = {
        admissionNo: data.admissionNo,
        rollNo: data.rollNo,
        nameUrdu: data.nameUrdu,
        nameEnglish: data.nameEnglish || null,
        fatherNameUrdu: data.fatherNameUrdu,
        fatherNameEng: data.fatherNameEng || null,
        phone: data.phone || null,
        address: data.address || null,
        remarks: data.remarks || null,
        classId: data.classId,
        photo: typeof data.photo === 'string' ? data.photo : null,
      };

      // Add admission date fields (safe — Prisma ignores unknown fields in SQLite)
      if (data.admissionDateGreg) createData.admissionDateGreg = data.admissionDateGreg;
      if (data.admissionDateHijriDay) createData.admissionDateHijriDay = Number(data.admissionDateHijriDay);
      if (data.admissionDateHijriMonth) createData.admissionDateHijriMonth = Number(data.admissionDateHijriMonth);
      if (data.admissionDateHijriYear) createData.admissionDateHijriYear = Number(data.admissionDateHijriYear);

      const student = await tx.student.create({ data: createData });

      // Log activity
      await tx.activityLog.create({
        data: {
          action: 'STUDENT_CREATED',
          module: 'STUDENT',
          details: `Student "${data.nameUrdu}" (Adm: ${data.admissionNo}) added to system`,
        },
      });

      return student;
    });

    return student;
  }

  async update(id: string, data: any) {
    const student = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.student.findUnique({ where: { id } });
      if (!existing) throw new Error('Student not found');

      // Check unique constraints if changed
      if (data.admissionNo && data.admissionNo !== existing.admissionNo) {
        const dup = await tx.student.findUnique({
          where: { admissionNo: data.admissionNo },
        });
        if (dup) throw new Error('Admission number already exists');
      }

      if (data.rollNo && data.classId) {
        const dupRoll = await tx.student.findFirst({
          where: {
            rollNo: data.rollNo,
            classId: data.classId || existing.classId,
            isDeleted: false,
            id: { not: id },
          },
        });
        if (dupRoll) throw new Error('Roll number already exists in this class');
      }

      const updated = await tx.student.update({ where: { id }, data });

      await tx.activityLog.create({
        data: {
          action: 'STUDENT_UPDATED',
          module: 'STUDENT',
          details: `Student "${existing.nameUrdu}" (Adm: ${existing.admissionNo}) updated`,
        },
      });

      return updated;
    });
    return student;
  }

  async delete(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const student = await attachClass(tx, await tx.student.findUnique({ where: { id } }));
      if (!student) throw new Error('Student not found');

      // Move to recycle bin
      await tx.recycleBin.create({
        data: {
          entityType: 'STUDENT',
          entityId: id,
          data: JSON.stringify(student),
        },
      });

      // Soft delete
      await tx.student.update({
        where: { id },
        data: { isDeleted: true },
      });

      await tx.activityLog.create({
        data: {
          action: 'STUDENT_DELETED',
          module: 'STUDENT',
          details: `Student "${student.nameUrdu}" (Adm: ${student.admissionNo}) moved to recycle bin`,
        },
      });

      return { success: true };
    });
  }

  async updateStatus(
    id: string,
    status: string,
    data?: {
      completedDate?: string;
      completedRemarks?: string;
      remarks?: string;
      partialReason?: string;
      partialStage?: string;
    }
  ) {
    return this.prisma.$transaction(async (tx) => {
      const student = await tx.student.findUnique({ where: { id } });
      if (!student) throw new Error('Student not found');

      // The status dialog sends its text as `remarks`; previously only
      // `completedRemarks` was read, so those remarks were silently dropped.
      const statusRemarks = data?.completedRemarks ?? data?.remarks;

      const updateData: any = { status };
      if (status === 'COMPLETED') {
        updateData.completedDate = data?.completedDate || new Date().toISOString();
        updateData.completedRemarks = statusRemarks;
      } else if (status === 'PARTIAL') {
        // Partially completed students also record a leaving date
        updateData.completedDate = data?.completedDate || new Date().toISOString();
        updateData.completedRemarks = statusRemarks;
        updateData.partialReason = data?.partialReason;
        updateData.partialStage = data?.partialStage;
      }

      const updated = await tx.student.update({ where: { id }, data: updateData });

      await tx.activityLog.create({
        data: {
          action: 'STUDENT_STATUS_CHANGED',
          module: 'STUDENT',
          details: `Student "${student.nameUrdu}" status changed to ${status}`,
        },
      });

      return updated;
    });
  }

  async promote(id: string, toClassId: string, remarks?: string) {
    return this.prisma.$transaction(async (tx) => {
      const student = await attachClass(tx, await tx.student.findUnique({ where: { id } }));
      if (!student) throw new Error('Student not found');

      const toClass = await tx.class.findUnique({ where: { id: toClassId } });
      if (!toClass) throw new Error('Target class not found');

      // A student whose previous class was deleted can still be moved into a
      // valid class; this is how such records are repaired.
      const fromClassName = student.class?.name ?? '(deleted class)';

      // Create promotion record
      await tx.promotion.create({
        data: {
          studentId: id,
          fromClassId: student.classId,
          fromClassName,
          toClassId: toClassId,
          toClassName: toClass.name,
          remarks,
        },
      });

      // Update student class
      await tx.student.update({
        where: { id },
        data: { classId: toClassId },
      });

      await tx.activityLog.create({
        data: {
          action: 'STUDENT_PROMOTED',
          module: 'STUDENT',
          details: `Student "${student.nameUrdu}" promoted from "${fromClassName}" to "${toClass.name}"`,
        },
      });

      return { success: true };
    });
  }

  async search(query: string) {
    if (!query || query.trim().length < 2) return [];
    return this.prisma.student.findMany({
      where: {
        isDeleted: false,
        OR: [
          { nameUrdu: { contains: query } },
          { nameEnglish: { contains: query } },
          { fatherNameUrdu: { contains: query } },
          { fatherNameEng: { contains: query } },
          { admissionNo: { contains: query } },
          { rollNo: { contains: query } },
          { phone: { contains: query } },
        ],
      },
      take: 20,
    }).then((rows) => attachClasses(this.prisma, rows));
  }

  async uploadPhoto(id: string, sourcePath: string) {
    const ext = path.extname(sourcePath);
    const fileName = `${id}${ext}`;
    const destPath = path.join(this.paths.students, fileName);

    fs.copyFileSync(sourcePath, destPath);

    await this.prisma.student.update({
      where: { id },
      data: { photo: destPath },
    });

    return destPath;
  }

  async getTimeline(id: string) {
    const [student, promotions, results, attendance] = await Promise.all([
      this.prisma.student.findUnique({ where: { id } }).then((s) => attachClass(this.prisma, s)),
      this.prisma.promotion.findMany({
        where: { studentId: id },
        orderBy: { promotedAt: 'desc' },
      }),
      this.prisma.result.findMany({
        where: { studentId: id },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.attendance.findMany({
        where: { studentId: id },
        orderBy: { gregDate: 'desc' },
        take: 30,
      }),
    ]);

    const timeline: any[] = [];

    // Admission event
    if (student) {
      timeline.push({
        type: 'ADMISSION',
        date: student.createdAt,
        details: `Admitted to ${student.class?.name}`,
      });
    }

    // Promotions
    promotions.forEach((p) => {
      timeline.push({
        type: 'PROMOTION',
        date: p.promotedAt,
        details: `Promoted from ${p.fromClassName} to ${p.toClassName}`,
        remarks: p.remarks,
      });
    });

    // Results
    results.forEach((r) => {
      timeline.push({
        type: 'RESULT',
        date: r.createdAt,
        details: `${r.examType}: ${r.obtainedMarks}/${r.totalMarks} (${r.percentage.toFixed(1)}%)`,
      });
    });

    // Status changes
    if (student?.status !== 'ACTIVE') {
      timeline.push({
        type: 'STATUS_CHANGE',
        date: student?.updatedAt,
        details: `Status changed to ${student?.status}`,
        remarks: student?.completedRemarks || student?.partialReason,
      });
    }

    // Sort by date descending
    timeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return timeline;
  }

  async count(filters?: { status?: string; classId?: string }) {
    const where: any = { isDeleted: false };
    if (filters?.status) where.status = filters.status;
    if (filters?.classId) where.classId = filters.classId;
    return this.prisma.student.count({ where });
  }
}
