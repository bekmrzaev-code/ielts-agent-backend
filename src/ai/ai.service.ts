import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { PrismaService } from '../database/prisma.service';
import { AIServiceException } from '../common/exceptions/custom.exceptions';

export interface AIAnalysisRequest {
  systemPrompt: string;
  userPrompt: string;
  model?: 'openai' | 'anthropic';
  temperature?: number;
  maxTokens?: number;
  userId?: string;
  requestType?: string;
}

export interface AIAnalysisResponse {
  content: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cost: number;
}

@Injectable()
export class AIService {
  private readonly logger = new Logger(AIService.name);
  private openaiClient: OpenAI;
  private anthropicClient: Anthropic;

  constructor(private configService: ConfigService, private prisma: PrismaService) {
    const aiConfig = this.configService.get('ai');

    this.openaiClient = new OpenAI({
      apiKey: aiConfig.openai.apiKey,
    });

    this.anthropicClient = new Anthropic({
      apiKey: aiConfig.anthropic.apiKey,
    });
  }

  // ============================================
  // ESSAY ANALYSIS
  // ============================================

  async analyzeEssay(
    essay: string,
    taskType: string,
    userId: string,
  ): Promise<AIAnalysisResponse> {
    const systemPrompt = this.getSystemPrompt('ESSAY_ANALYSIS');

    const userPrompt = `
Analyze the following IELTS ${taskType} essay and provide:
1. Grammar analysis (score 0-9, list issues)
2. Coherence and cohesion (score 0-9)
3. Lexical resource (score 0-9)
4. Task response (score 0-9)
5. Estimated band score
6. Sentence-by-sentence corrections
7. Rewritten high-band version
8. Personalized tips for improvement

ESSAY:
${essay}

Respond in JSON format.
    `;

    try {
      const response = await this.analyzeWithOpenAI({
        systemPrompt,
        userPrompt,
        userId,
        requestType: 'ESSAY_ANALYSIS',
        maxTokens: 2000,
      });

      return response;
    } catch (err) {
      this.logger.error(`Essay analysis failed: ${err.message}`);
      throw new AIServiceException('Failed to analyze essay', err.message);
    }
  }

  // ============================================
  // SPEAKING ANALYSIS
  // ============================================

  async analyzeSpeaking(
    transcript: string,
    partNumber: number,
    userId: string,
  ): Promise<AIAnalysisResponse> {
    const systemPrompt = this.getSystemPrompt('SPEAKING_ANALYSIS');

    const userPrompt = `
Analyze the following IELTS Speaking Part ${partNumber} transcript and provide:
1. Pronunciation analysis (score 0-9)
2. Hesitations and fillers count
3. Fluency analysis (score 0-9)
4. Coherence analysis (score 0-9)
5. Lexical resource (score 0-9)
6. Grammar analysis (score 0-9)
7. Estimated band score
8. Areas for improvement
9. Follow-up IELTS questions for practice

TRANSCRIPT:
${transcript}

Respond in JSON format.
    `;

    try {
      const response = await this.analyzeWithOpenAI({
        systemPrompt,
        userPrompt,
        userId,
        requestType: 'SPEAKING_ANALYSIS',
        maxTokens: 1500,
      });

      return response;
    } catch (err) {
      this.logger.error(`Speaking analysis failed: ${err.message}`);
      throw new AIServiceException('Failed to analyze speaking', err.message);
    }
  }

  // ============================================
  // EXERCISE GENERATION
  // ============================================

  async generateExercise(
    skillArea: string,
    difficultyLevel: string,
    topic?: string,
    userId?: string,
  ): Promise<AIAnalysisResponse> {
    const systemPrompt = this.getSystemPrompt('EXERCISE_GENERATION');

    const userPrompt = `
Generate an IELTS ${skillArea} exercise with difficulty level: ${difficultyLevel}
${topic ? `Topic: ${topic}` : ''}

Include:
1. Exercise prompt/instructions
2. Expected answer guidelines
3. Evaluation criteria
4. Sample high-band answer
5. Common mistakes to avoid
6. Tips for improvement

Respond in JSON format.
    `;

    try {
      const response = await this.analyzeWithAnthropic({
        systemPrompt,
        userPrompt,
        userId,
        requestType: 'EXERCISE_GENERATION',
        maxTokens: 1500,
      });

      return response;
    } catch (err) {
      this.logger.error(`Exercise generation failed: ${err.message}`);
      throw new AIServiceException('Failed to generate exercise', err.message);
    }
  }

  // ============================================
  // AI ORCHESTRATION LAYER
  // ============================================

  private async analyzeWithOpenAI(request: AIAnalysisRequest): Promise<AIAnalysisResponse> {
    try {
      const aiConfig = this.configService.get('ai');
      const response = await this.openaiClient.chat.completions.create({
        model: aiConfig.openai.model,
        messages: [
          { role: 'system', content: request.systemPrompt },
          { role: 'user', content: request.userPrompt },
        ],
        temperature: request.temperature || aiConfig.openai.temperature,
        max_tokens: request.maxTokens || aiConfig.openai.maxTokens,
      });

      const content = response.choices[0].message.content || '';
      const inputTokens = response.usage?.prompt_tokens || 0;
      const outputTokens = response.usage?.completion_tokens || 0;
      const totalTokens = response.usage?.total_tokens || 0;

      // Calculate cost (prices as of 2024)
      const inputCost = (inputTokens / 1000000) * 0.005; // $5 per 1M input tokens
      const outputCost = (outputTokens / 1000000) * 0.015; // $15 per 1M output tokens
      const cost = inputCost + outputCost;

      // Log token usage
      await this.logTokenUsage({
        model: aiConfig.openai.model,
        provider: 'openai',
        inputTokens,
        outputTokens,
        totalTokens,
        estimatedCost: cost,
        userId: request.userId,
        requestType: request.requestType,
      });

      return {
        content,
        model: aiConfig.openai.model,
        inputTokens,
        outputTokens,
        totalTokens,
        cost,
      };
    } catch (err) {
      this.logger.error(`OpenAI request failed: ${err.message}`);
      throw new AIServiceException('OpenAI API error', err.message);
    }
  }

  private async analyzeWithAnthropic(request: AIAnalysisRequest): Promise<AIAnalysisResponse> {
    try {
      const aiConfig = this.configService.get('ai');
      const response = await this.anthropicClient.messages.create({
        model: aiConfig.anthropic.model,
        max_tokens: request.maxTokens || aiConfig.anthropic.maxTokens,
        system: request.systemPrompt,
        messages: [
          { role: 'user', content: request.userPrompt },
        ],
        temperature: request.temperature || aiConfig.anthropic.temperature,
      });

      const content = response.content[0].type === 'text' ? response.content[0].text : '';
      const inputTokens = response.usage.input_tokens;
      const outputTokens = response.usage.output_tokens;
      const totalTokens = inputTokens + outputTokens;

      // Calculate cost (prices as of 2024)
      const inputCost = (inputTokens / 1000000) * 0.003; // $3 per 1M input tokens
      const outputCost = (outputTokens / 1000000) * 0.015; // $15 per 1M output tokens
      const cost = inputCost + outputCost;

      // Log token usage
      await this.logTokenUsage({
        model: aiConfig.anthropic.model,
        provider: 'anthropic',
        inputTokens,
        outputTokens,
        totalTokens,
        estimatedCost: cost,
        userId: request.userId,
        requestType: request.requestType,
      });

      return {
        content,
        model: aiConfig.anthropic.model,
        inputTokens,
        outputTokens,
        totalTokens,
        cost,
      };
    } catch (err) {
      this.logger.error(`Anthropic request failed: ${err.message}`);
      throw new AIServiceException('Anthropic API error', err.message);
    }
  }

  // ============================================
  // PROMPT MANAGEMENT
  // ============================================

  private getSystemPrompt(promptType: string): string {
    const promptMap: Record<string, string> = {
      ESSAY_ANALYSIS: `You are an expert IELTS examiner with 20+ years of experience. 
Analyze essays using the official IELTS rubric for Writing Task 1 and 2.
Provide precise, actionable feedback that helps students improve their band score.
Be encouraging but honest about areas needing improvement.`,
      
      SPEAKING_ANALYSIS: `You are an expert IELTS speaking assessor.
Evaluate speaking using the official IELTS criteria: Fluency & Coherence, Lexical Resource, 
Grammar Accuracy & Range, and Pronunciation.
Provide specific examples from the transcript to support your assessment.`,
      
      EXERCISE_GENERATION: `You are an expert IELTS curriculum designer.
Create engaging, realistic exercises that help students practice for the actual exam.
Ensure exercises align with official IELTS standards and difficulty levels.
Provide clear, helpful feedback on answers.`,
    };

    return promptMap[promptType] || promptMap.ESSAY_ANALYSIS;
  }

  // ============================================
  // TOKEN USAGE TRACKING
  // ============================================

  private async logTokenUsage(data: {
    model: string;
    provider: string;
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    estimatedCost: number;
    userId?: string;
    requestType?: string;
  }): Promise<void> {
    try {
      await this.prisma.aITokenUsage.create({
        data: {
          userId: data.userId,
          model: data.model,
          provider: data.provider,
          inputTokens: data.inputTokens,
          outputTokens: data.outputTokens,
          totalTokens: data.totalTokens,
          estimatedCost: new Decimal(data.estimatedCost),
          requestType: data.requestType,
        },
      });
    } catch (err) {
      this.logger.warn(`Failed to log token usage: ${err.message}`);
    }
  }

  async getTokenUsageStats(
    startDate: Date,
    endDate: Date,
  ): Promise<{ totalCost: number; totalTokens: number; byModel: any[] }> {
    const usage = await this.prisma.aITokenUsage.groupBy({
      by: ['model'],
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      _sum: {
        totalTokens: true,
        estimatedCost: true,
      },
    });

    const totalCost = usage.reduce((sum, item) => {
      const cost = item._sum.estimatedCost instanceof Decimal
        ? item._sum.estimatedCost.toNumber()
        : parseFloat(item._sum.estimatedCost);
      return sum + cost;
    }, 0);

    const totalTokens = usage.reduce((sum, item) => sum + (item._sum.totalTokens || 0), 0);

    return {
      totalCost,
      totalTokens,
      byModel: usage.map(item => ({
        model: item.model,
        tokens: item._sum.totalTokens || 0,
        cost: item._sum.estimatedCost instanceof Decimal
          ? item._sum.estimatedCost.toNumber()
          : parseFloat(item._sum.estimatedCost),
      })),
    };
  }
}

// This is a placeholder, import from @prisma/client
class Decimal {
  constructor(value: number) {}
  toNumber(): number { return 0; }
}
