import { Module } from '@nestjs/common';
import { WritingService } from './writing.service';
import { WritingController } from './writing.controller';
import { AIService } from '../ai/ai.service';
import { PrismaService } from '../database/prisma.service';

@Module({
  imports: [],
  controllers: [WritingController],
  providers: [WritingService, AIService, PrismaService],
  exports: [WritingService],
})
export class WritingModule {}
