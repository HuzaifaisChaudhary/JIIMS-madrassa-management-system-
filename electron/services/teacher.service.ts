import { PrismaClient } from '@prisma/client';
import path from 'path';
import fs from 'fs';
import { attachAssignmentClasses } from './relations';

export class TeacherService {
  constructor(
    private prisma: PrismaClient,
    private paths: { teachers: string }
  ) {}

  async getAll(filters?: { type?: string; search?: string }) {
    const where: any = { isDeleted: false };
    if (filters?.type) where.type = filters.type;
    if (filters?.search) {
      where.OR = [
        { nameUrdu: { contains: filters.search } },
        { nameEnglish: { contains: filters.search } },
        { cnic: { contains: filters.search } },
        { phone: { contains: filters.search } },
      ];
    }

    // Assignments are loaded without the nested class and attached afterwards,
    // because assignments left behind by a deleted class made this query throw
    // and the whole teacher list failed to load.
    const teachers = await this.prisma.teacher.findMany({
      where,
      include: { classAssignments: true },
      orderBy: { createdAt: 'desc' },
    });
    return attachAssignmentClasses(this.prisma, teachers);
  }

  async getById(id: string) {
    const teacher = await this.prisma.teacher.findUnique({
      where: { id },
      include: {
        classAssignments: true,
        attendance: { orderBy: { gregDate: 'desc' }, take: 30 },
      },
    });
    if (!teacher) return null;
    const [withClasses] = await attachAssignmentClasses(this.prisma, [teacher]);
    return withClasses;
  }

  async create(data: {
    nameUrdu: string;
    nameEnglish?: string;
    cnic: string;
    phone?: string;
    address?: string;
    subjects?: string;
    type: string;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const teacher = await tx.teacher.create({ data });

      await tx.activityLog.create({
        data: {
          action: 'TEACHER_CREATED',
          module: 'TEACHER',
          details: `Teacher "${data.nameUrdu}" (CNIC: ${data.cnic}) added`,
        },
      });

      return teacher;
    });
  }

  async update(id: string, data: any) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.teacher.findUnique({ where: { id } });
      if (!existing) throw new Error('Teacher not found');

      const updated = await tx.teacher.update({ where: { id }, data });

      await tx.activityLog.create({
        data: {
          action: 'TEACHER_UPDATED',
          module: 'TEACHER',
          details: `Teacher "${existing.nameUrdu}" updated`,
        },
      });

      return updated;
    });
  }

  async delete(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const teacher = await tx.teacher.findUnique({
        where: { id },
        include: { classAssignments: true },
      });
      if (!teacher) throw new Error('Teacher not found');

      // Recycle bin
      await tx.recycleBin.create({
        data: {
          entityType: 'TEACHER',
          entityId: id,
          data: JSON.stringify(teacher),
        },
      });

      // Remove class assignments
      await tx.classTeacher.deleteMany({ where: { teacherId: id } });

      // Soft delete
      await tx.teacher.update({
        where: { id },
        data: { isDeleted: true },
      });

      await tx.activityLog.create({
        data: {
          action: 'TEACHER_DELETED',
          module: 'TEACHER',
          details: `Teacher "${teacher.nameUrdu}" moved to recycle bin`,
        },
      });

      return { success: true };
    });
  }

  async search(query: string) {
    if (!query || query.trim().length < 2) return [];
    return this.prisma.teacher.findMany({
      where: {
        isDeleted: false,
        OR: [
          { nameUrdu: { contains: query } },
          { nameEnglish: { contains: query } },
          { cnic: { contains: query } },
          { phone: { contains: query } },
        ],
      },
      include: { classAssignments: true },
      take: 20,
    }).then((rows) => attachAssignmentClasses(this.prisma, rows));
  }

  async uploadPhoto(id: string, sourcePath: string) {
    const ext = path.extname(sourcePath);
    const fileName = `${id}${ext}`;
    const destPath = path.join(this.paths.teachers, fileName);

    fs.copyFileSync(sourcePath, destPath);

    await this.prisma.teacher.update({
      where: { id },
      data: { photo: destPath },
    });

    return destPath;
  }

  async count() {
    return this.prisma.teacher.count({ where: { isDeleted: false } });
  }
}
