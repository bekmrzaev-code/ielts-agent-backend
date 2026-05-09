import { Injectable, Logger } from '@nestjs/common';
import { Queue, Worker, Job } from 'bullmq';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { AIService } from '../ai/ai.service';

export interface AnalyzeEssayJobData {
  essayId: string;
  userId: string;
  essayText: string;
  taskType: string;
}

export interface AnalyzeSpeakingJobData {
  recordingId: string;
  userId: string;
  transcript: string;
  partNumber: number;
}

export interface GenerateExerciseJobData {
  userId: string;
  skillArea: string;
  difficultyLevel: string;
  topic?: string;
}

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);
  private analyzeEssayQueue: Queue;
  private analyzeSpeakingQueue: Queue;
  private generateExerciseQueue: Queue;
  private updateProgressQueue: Queue;

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
    private aiService: AIService,
  ) {
    const queueConfig = this.configService.get('queue');

    // Initialize queues
    this.analyzeEssayQueue = new Queue('analyze-essay', {
      connection: queueConfig.redis,
      defaultJobOptions: queueConfig.defaultJobOptions,
    });

    this.analyzeSpeakingQueue = new Queue('analyze-speaking', {
      connection: queueConfig.redis,
      defaultJobOptions: queueConfig.defaultJobOptions,
    });

    this.generateExerciseQueue = new Queue('generate-exercise', {
      connection: queueConfig.redis,
      defaultJobOptions: queueConfig.defaultJobOptions,
    });

    this.updateProgressQueue = new Queue('update-progress', {
      connection: queueConfig.redis,
      defaultJobOptions: queueConfig.defaultJobOptions,
    });

    // Setup workers
    this.setupWorkers();
  }

  private setupWorkers(): void {
    const queueConfig = this.configService.get('queue');

    // Essay Analysis Worker
    new Worker('analyze-essay', this.handleAnalyzeEssay.bind(this), {
      connection: queueConfig.redis,
      concurrency: queueConfig.concurrency,
    });

    // Speaking Analysis Worker
    new Worker('analyze-speaking', this.handleAnalyzeSpeaking.bind(this), {
      connection: queueConfig.redis,
      concurrency: queueConfig.concurrency,
    });

    // Exercise Generation Worker
    new Worker('generate-exercise', this.handleGenerateExercise.bind(this), {
      connection: queueConfig.redis,
      concurrency: queueConfig.concurrency,
    });

    // Progress Update Worker
    new Worker('update-progress', this.handleUpdateProgress.bind(this), {
      connection: queueConfig.redis,
      concurrency: queueConfig.concurrency,
    });

    this.logger.log('Queue workers initialized');
  }

  // ============================================
  // JOB PRODUCERS
  // ============================================

  async enqueueEssayAnalysis(data: AnalyzeEssayJobData): Promise<void> {
    try {
      await this.analyzeEssayQueue.add('analyze', data, {
        jobId: `essay-${data.essayId}`,
        priority: 10,
      });
      this.logger.log(`Enqueued essay analysis for ${data.essayId}`);
    } catch (err) {
      this.logger.error(`Failed to enqueue essay analysis: ${err.message}`);
      throw err;
    }
  }

  async enqueueSpeakingAnalysis(data: AnalyzeSpeakingJobData): Promise<void> {
    try {
      await this.analyzeSpeakingQueue.add('analyze', data, {
        jobId: `speaking-${data.recordingId}`,
        priority: 10,
      });
      this.logger.log(`Enqueued speaking analysis for ${data.recordingId}`);
    } catch (err) {
      this.logger.error(`Failed to enqueue speaking analysis: ${err.message}`);
      throw err;
    }
  }

  async enqueueExerciseGeneration(data: GenerateExerciseJobData): Promise<void> {
    try {
      await this.generateExerciseQueue.add('generate', data, {
        priority: 5,
      });
      this.logger.log(`Enqueued exercise generation for ${data.skillArea}`);
    } catch (err) {
      this.logger.error(`Failed to enqueue exercise generation: ${err.message}`);
      throw err;
    }
  }

  async enqueueProgressUpdate(userId: string, weekNumber: number): Promise<void> {
    try {
      await this.updateProgressQueue.add('update', { userId, weekNumber }, {
        jobId: `progress-${userId}-${weekNumber}`,
      });
      this.logger.log(`Enqueued progress update for user ${userId}`);
    } catch (err) {
      this.logger.error(`Failed to enqueue progress update: ${err.message}`);
      throw err;
    }
  }

  // ============================================
  // JOB HANDLERS
  // ============================================

  private async handleAnalyzeEssay(job: Job<AnalyzeEssayJobData>): Promise<void> {
    try {
      this.logger.log(`Processing essay analysis job: ${job.id}`);

      const { essayId, userId, essayText, taskType } = job.data;

      // Call AI service
      const analysis = await this.aiService.analyzeEssay(essayText, taskType, userId);

      let analysisData;
      try {
        analysisData = JSON.parse(analysis.content);
      } catch {
        analysisData = { raw: analysis.content };
      }

      // Update database
      await this.prisma.essaySubmission.update({
        where: { id: essayId },
        data: {
          isAnalyzed: true,
          analyzedAt: new Date(),
          analyzerModel: analysis.model,
          grammarScore: analysisData.grammarScore,
          grammarDetails: JSON.stringify(analysisData.grammarAnalysis),
          coherenceScore: analysisData.coherenceScore,
          coherenceDetails: JSON.stringify(analysisData.coherence),
          lexicalScore: analysisData.lexicalScore,
          lexicalDetails: JSON.stringify(analysisData.lexicalResource),
          taskResponseScore: analysisData.taskResponseScore,
          taskResponseDetails: JSON.stringify(analysisData.taskResponse),
          estimatedBandScore: analysisData.estimatedBand,
          overallFeedback: analysisData.overallFeedback,
          sentenceCorrections: JSON.stringify(analysisData.sentenceCorrections),
          rewrittenEssayHighBand: analysisData.rewrittenEssay,
          personalizedTips: JSON.stringify(analysisData.personalizedTips),
        },
      });

      // Enqueue progress update
      await this.enqueueProgressUpdate(userId, this.getCurrentWeekNumber());

      this.logger.log(`Completed essay analysis job: ${job.id}`);
    } catch (err) {
      this.logger.error(`Essay analysis job failed: ${err.message}`);
      throw err;
    }
  }

  private async handleAnalyzeSpeaking(job: Job<AnalyzeSpeakingJobData>): Promise<void> {
    try {
      this.logger.log(`Processing speaking analysis job: ${job.id}`);

      const { recordingId, userId, transcript, partNumber } = job.data;

      // Call AI service
      const analysis = await this.aiService.analyzeSpeaking(transcript, partNumber, userId);

      let analysisData;
      try {
        analysisData = JSON.parse(analysis.content);
      } catch {
        analysisData = { raw: analysis.content };
      }

      // Update database
      await this.prisma.speakingRecording.update({
        where: { id: recordingId },
        data: {
          isAnalyzed: true,
          analyzedAt: new Date(),
          analyzerModel: analysis.model,
          pronunciationScore: analysisData.pronunciationScore,
          pronunciationDetails: JSON.stringify(analysisData.pronunciation),
          hesitatnDataCount: analysisData.hesitations,
          fillerWordCount: analysisData.fillerWords,
          fluencyScore: analysisData.fluencyScore,
          fluencyDetails: JSON.stringify(analysisData.fluency),
          coherenceScore: analysisData.coherenceScore,
          coherenceDetails: JSON.stringify(analysisData.coherence),
          estimatedBandScore: analysisData.estimatedBand,
          overallFeedback: analysisData.overallFeedback,
          improvementAreas: JSON.stringify(analysisData.improvements),
          followUpQuestions: JSON.stringify(analysisData.followUpQuestions),
        },
      });

      // Enqueue progress update
      await this.enqueueProgressUpdate(userId, this.getCurrentWeekNumber());

      this.logger.log(`Completed speaking analysis job: ${job.id}`);
    } catch (err) {
      this.logger.error(`Speaking analysis job failed: ${err.message}`);
      throw err;
    }
  }

  private async handleGenerateExercise(job: Job<GenerateExerciseJobData>): Promise<void> {
    try {
      this.logger.log(`Processing exercise generation job: ${job.id}`);

      const { userId, skillArea, difficultyLevel, topic } = job.data;

      // Call AI service
      const exercise = await this.aiService.generateExercise(
        skillArea,
        difficultyLevel,
        topic,
        userId,
      );

      let exerciseData;
      try {
        exerciseData = JSON.parse(exercise.content);
      } catch {
        exerciseData = { raw: exercise.content };
      }

      // Store exercise in database (integration with StudyModule/StudyExercise)
      // This would depend on your specific implementation
      this.logger.log(`Generated exercise: ${skillArea} - ${difficultyLevel}`);
    } catch (err) {
      this.logger.error(`Exercise generation job failed: ${err.message}`);
      throw err;
    }
  }

  private async handleUpdateProgress(job: Job<{ userId: string; weekNumber: number }>): Promise<void> {
    try {
      this.logger.log(`Updating progress for user ${job.data.userId}, week ${job.data.weekNumber}`);

      const { userId, weekNumber } = job.data;

      // Calculate progress metrics
      const weekStart = this.getWeekStart(weekNumber);
      const weekEnd = this.getWeekEnd(weekNumber);

      const essaysCount = await this.prisma.essaySubmission.count({
        where: {
          userId,
          createdAt: { gte: weekStart, lte: weekEnd },
        },
      });

      const recordingsCount = await this.prisma.speakingRecording.count({
        where: {
          userId,
          createdAt: { gte: weekStart, lte: weekEnd },
        },
      });

      const avgWritingBand = await this.prisma.essaySubmission.aggregate({
        where: {
          userId,
          createdAt: { gte: weekStart, lte: weekEnd },
        },
        _avg: { estimatedBandScore: true },
      });

      const avgSpeakingBand = await this.prisma.speakingRecording.aggregate({
        where: {
          userId,
          createdAt: { gte: weekStart, lte: weekEnd },
        },
        _avg: { estimatedBandScore: true },
      });

      // Create/update progress record
      await this.prisma.learningProgress.upsert({
        where: {
          userId_skillArea_weekNumber: {
            userId,
            skillArea: 'WRITING',
            weekNumber,
          },
        },
        create: {
          userId,
          skillArea: 'WRITING',
          weekNumber,
          tasksCompleted: essaysCount,
          averageScore: avgWritingBand._avg.estimatedBandScore,
          weekStartDate: weekStart,
          weekEndDate: weekEnd,
        },
        update: {
          tasksCompleted: essaysCount,
          averageScore: avgWritingBand._avg.estimatedBandScore,
        },
      });

      this.logger.log(`Updated progress for user ${userId}`);
    } catch (err) {
      this.logger.error(`Progress update job failed: ${err.message}`);
      throw err;
    }
  }

  // ============================================
  // UTILITY METHODS
  // ============================================

  private getCurrentWeekNumber(): number {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1);
    const diff = now.getTime() - start.getTime();
    const oneWeek = 1000 * 60 * 60 * 24 * 7;
    return Math.floor(diff / oneWeek) + 1;
  }

  private getWeekStart(weekNumber: number): Date {
    const year = new Date().getFullYear();
    const jan4 = new Date(year, 0, 4);
    const dayOfWeek = jan4.getDay();
    const startOfWeek = new Date(jan4);
    startOfWeek.setDate(jan4.getDate() - dayOfWeek + 1);
    const week1 = new Date(startOfWeek);
    week1.setDate(startOfWeek.getDate() + (weekNumber - 1) * 7);
    return week1;
  }

  private getWeekEnd(weekNumber: number): Date {
    const end = new Date(this.getWeekStart(weekNumber));
    end.setDate(end.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return end;
  }

  async getQueueStats(): Promise<any> {
    return {
      essayQueue: {
        waiting: await this.analyzeEssayQueue.getWaitingCount(),
        active: await this.analyzeEssayQueue.getActiveCount(),
        delayed: await this.analyzeEssayQueue.getDelayedCount(),
        failed: await this.analyzeEssayQueue.getFailedCount(),
      },
      speakingQueue: {
        waiting: await this.analyzeSpeakingQueue.getWaitingCount(),
        active: await this.analyzeSpeakingQueue.getActiveCount(),
        delayed: await this.analyzeSpeakingQueue.getDelayedCount(),
        failed: await this.analyzeSpeakingQueue.getFailedCount(),
      },
      exerciseQueue: {
        waiting: await this.generateExerciseQueue.getWaitingCount(),
        active: await this.generateExerciseQueue.getActiveCount(),
      },
    };
  }
}
