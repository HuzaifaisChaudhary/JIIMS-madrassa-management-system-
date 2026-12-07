import { PrismaClient } from '@prisma/client';

export class WorkerService {
  constructor(private prisma: PrismaClient) {}

  async getAll(filters?: { search?: string }) {
    const where: any = { isDeleted: false };
    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search } },
        { cnic: { contains: filters.search } },
        { phone: { contains: filters.search } },
        { designation: { contains: filters.search } },
      ];
    }
    return this.prisma.worker.findMany({ where, orderBy: { name: 'asc' } });
  }

  async getById(id: string) {
    return this.prisma.worker.findUnique({ where: { id } });
  }

  async create(data: any) {
    return this.prisma.$transaction(async (tx) => {
      const worker = await tx.worker.create({
        data: {
          name: data.name,
          phone: data.phone || null,
          cnic: data.cnic || null,
          address: data.address || null,
          photo: typeof data.photo === 'string' ? data.photo : null,
          designation: data.designation || null,
          joiningDate: data.joiningDate || null,
          remarks: data.remarks || null,
        },
      });
      await tx.activityLog.create({
        data: { action: 'WORKER_CREATED', module: 'WORKER', details: `Worker "${data.name}" created` },
      });
      return worker;
    });
  }

  async update(id: string, data: any) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.worker.findUnique({ where: { id } });
      if (!existing) throw new Error('Worker not found');
      const worker = await tx.worker.update({
        where: { id },
        data: {
          name: data.name,
          phone: data.phone || null,
          cnic: data.cnic || null,
          address: data.address || null,
          photo: typeof data.photo === 'string' ? data.photo : null,
          designation: data.designation || null,
          joiningDate: data.joiningDate || null,
          remarks: data.remarks || null,
        },
      });
      await tx.activityLog.create({
        data: { action: 'WORKER_UPDATED', module: 'WORKER', details: `Worker "${data.name}" updated` },
      });
      return worker;
    });
  }

  async delete(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const worker = await tx.worker.findUnique({ where: { id } });
      if (!worker) throw new Error('Worker not found');
      await tx.worker.update({ where: { id }, data: { isDeleted: true } });
      await tx.recycleBin.create({
        data: { entityType: 'WORKER', entityId: id, data: JSON.stringify(worker) },
      });
      await tx.activityLog.create({
        data: { action: 'WORKER_DELETED', module: 'WORKER', details: `Worker "${worker.name}" deleted` },
      });
      return worker;
    });
  }

  async removePhoto(id: string) {
    return this.prisma.worker.update({ where: { id }, data: { photo: null } });
  }
}
