import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { WritingService, SubmitEssayDto } from './writing.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { GetUserId } from '../common/decorators';

@Controller('writing')
@UseGuards(JwtAuthGuard)
export class WritingController {
  constructor(private writingService: WritingService) {}

  @Post('submit-essay')
  async submitEssay(
    @GetUserId() userId: string,
    @Body() dto: SubmitEssayDto,
  ): Promise<any> {
    return this.writingService.submitEssay(userId, dto);
  }

  @Get('submission/:id')
  async getSubmission(
    @GetUserId() userId: string,
    @Param('id') submissionId: string,
  ): Promise<any> {
    return this.writingService.getEssaySubmission(userId, submissionId);
  }

  @Get('submissions')
  async getSubmissions(
    @GetUserId() userId: string,
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 10,
  ): Promise<any> {
    return this.writingService.getUserEssays(userId, page, pageSize);
  }

  @Get('stats')
  async getStats(@GetUserId() userId: string): Promise<any> {
    return this.writingService.getEssayStats(userId);
  }
}
