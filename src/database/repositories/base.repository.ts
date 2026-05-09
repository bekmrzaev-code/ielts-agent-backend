import { PrismaService } from '../prisma.service';

export abstract class BaseRepository<T> {
  protected model: any;

  constructor(protected prisma: PrismaService) {}

  async findById(id: string): Promise<T | null> {
    return this.model.findUnique({
      where: { id },
    });
  }

  async findOne(where: any): Promise<T | null> {
    return this.model.findFirst({
      where,
    });
  }

  async findMany(where: any = {}, skip: number = 0, take: number = 10): Promise<T[]> {
    return this.model.findMany({
      where,
      skip,
      take,
    });
  }

  async create(data: any): Promise<T> {
    return this.model.create({
      data,
    });
  }

  async update(id: string, data: any): Promise<T> {
    return this.model.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<T> {
    return this.model.delete({
      where: { id },
    });
  }

  async count(where: any = {}): Promise<number> {
    return this.model.count({
      where,
    });
  }

  async findPaginated(
    where: any = {},
    page: number = 1,
    pageSize: number = 10,
  ): Promise<{ data: T[]; total: number; page: number; pageSize: number }> {
    const skip = (page - 1) * pageSize;
    const [data, total] = await Promise.all([
      this.model.findMany({
        where,
        skip,
        take: pageSize,
      }),
      this.model.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      pageSize,
    };
  }
}
