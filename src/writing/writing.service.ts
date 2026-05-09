import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { AIService } from '../ai/ai.service';
import { ResourceNotFoundException } from '../common/exceptions/custom.exceptions';

export class SubmitEssayDto {
  essayText: string;
  wordCount: number;
  taskType: string;
  topic: string;
  questionId?: string;
}

@Injectable()
export class WritingService {
  private readonly logger = new Logger(WritingService.name);

  constructor(
    private prisma: PrismaService,
    private aiService: AIService,
  ) {}

  async submitEssay(userId: string, dto: SubmitEssayDto): Promise<any> {
    // Create essay submission record
    const submission = await this.prisma.essaySubmission.create({
      data: {
        userId,
        essayText: dto.essayText,
        wordCount: dto.wordCount,
        characterCount: dto.essayText.length,
        taskType: dto.taskType,
        topic: dto.topic,
        questionId: dto.questionId,
      },
    });

    // Queue analysis job
    // This would be sent to BullMQ queue for async processing
    // For now, we'll analyze synchronously

    try {
      const aiAnalysis = await this.aiService.analyzeEssay(
        dto.essayText,
        dto.taskType,
        userId,
      );

      // Parse the JSON response
      let analysisData;
      try {
        analysisData = JSON.parse(aiAnalysis.content);
      } catch {
        analysisData = { raw: aiAnalysis.content };
      }

      // Update submission with analysis
      const updatedSubmission = await this.prisma.essaySubmission.update({
        where: { id: submission.id },
        data: {
          isAnalyzed: true,
          analyzedAt: new Date(),
          analyzerModel: aiAnalysis.model,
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

      return updatedSubmission;
    } catch (err) {
      this.logger.error(`Essay analysis failed: ${err.message}`);
      throw err;
    }
  }

  async getEssaySubmission(userId: string, submissionId: string): Promise<any> {
    const submission = await this.prisma.essaySubmission.findFirst({
      where: {
        id: submissionId,
        userId,
      },
    });

    if (!submission) {
      throw new ResourceNotFoundException('Essay submission');
    }

    return submission;
  }

  async getUserEssays(userId: string, page: number = 1, pageSize: number = 10): Promise<any> {
    const skip = (page - 1) * pageSize;

    const [essays, total] = await Promise.all([
      this.prisma.essaySubmission.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      this.prisma.essaySubmission.count({ where: { userId } }),
    ]);

    return {
      data: essays,
      total,
      page,
      pageSize,
    };
  }

  async getEssayStats(userId: string): Promise<any> {
    const stats = await this.prisma.essaySubmission.aggregate({
      where: { userId },
      _count: true,
      _avg: {
        estimatedBandScore: true,
        grammarScore: true,
        coherenceScore: true,
        lexicalScore: true,
      },
    });

    return {
      totalEssaysSubmitted: stats._count,
      averageBandScore: stats._avg.estimatedBandScore,
      averageGrammarScore: stats._avg.grammarScore,
      averageCoherenceScore: stats._avg.coherenceScore,
      averageLexicalScore: stats._avg.lexicalScore,
    };
  }
}
