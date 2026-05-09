import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { configModules } from './config';
import { AuthModule } from './auth/auth.module';
import { WritingModule } from './writing/writing.module';
import { PrismaService } from './database/prisma.service';
import { UserRepository } from './database/repositories/user.repository';
import { CacheService } from './cache/cache.service';
import { AIService } from './ai/ai.service';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      load: configModules,
    }),

    // Feature Modules
    AuthModule,
    WritingModule,
    // TODO: Add more modules as they're created
    // SpeakingModule,
    // LearningModule,
    // MemoryModule,
    // GamificationModule,
    // AnalyticsModule,
    // AdminModule,
  ],
  providers: [PrismaService, UserRepository, CacheService, AIService],
  exports: [PrismaService, UserRepository, CacheService, AIService],
})
export class AppModule {}
