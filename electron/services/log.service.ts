import { PrismaClient } from '@prisma/client';

export class LogService {
  constructor(private prisma: PrismaClient) {}

  async getAll(filters?: { module?: string; page?: number; limit?: number }) {
    const where: any = {};
    if (filters?.module) where.module = filters.module;

    const page = filters?.page || 1;
    const limit = filters?.limit || 50;

    const [logs, total] = await Promise.all([
      this.prisma.activityLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.activityLog.count({ where }),
    ]);

    return { logs, total, page, limit };
  }

  async getRecent(limit: number = 10) {
    return this.prisma.activityLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async log(action: string, module: string, details: string) {
    return this.prisma.activityLog.create({
      data: { action, module, details },
    });
  }
}
