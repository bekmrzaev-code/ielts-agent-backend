import { Injectable, OnModuleInit, INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    await this.$connect();
  }

  async enableShutdownHooks(app: INestApplication) {
    this.$on('beforeExit', async () => {
      await app.close();
    });
  }

  async cleanDatabase() {
    // This method is useful for testing
    const models = Reflect.ownKeys(this).filter(
      (key) => typeof this[key] === 'object' && this[key] !== null,
    );

    return Promise.all(
      models.map((modelKey) =>
        this[modelKey].deleteMany(),
      ),
    );
  }
}
