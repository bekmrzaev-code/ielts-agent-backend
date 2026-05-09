import { Body, Controller, Post, Get, Param } from '@nestjs/common';
import { AuthService } from './auth.service';
import { GetUser, IsPublic } from '../common/decorators';
import {
  SignUpDto,
  LoginDto,
  EmailVerificationDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  RefreshTokenDto,
  AuthResponseDto,
} from './dto/auth.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('signup')
  @IsPublic()
  async signup(@Body() dto: SignUpDto): Promise<AuthResponseDto> {
    return this.authService.signup(dto);
  }

  @Post('login')
  @IsPublic()
  async login(@Body() dto: LoginDto): Promise<AuthResponseDto> {
    return this.authService.login(dto);
  }

  @Post('refresh-token')
  @IsPublic()
  async refreshToken(@Body() dto: RefreshTokenDto): Promise<{ accessToken: string }> {
    return this.authService.refreshAccessToken(dto);
  }

  @Post('verify-email')
  @IsPublic()
  async verifyEmail(@Body() dto: EmailVerificationDto): Promise<{ message: string }> {
    return this.authService.verifyEmail(dto.token);
  }

  @Post('forgot-password')
  @IsPublic()
  async forgotPassword(@Body() dto: ForgotPasswordDto): Promise<{ message: string }> {
    return this.authService.requestPasswordReset(dto.email);
  }

  @Post('reset-password')
  @IsPublic()
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<{ message: string }> {
    return this.authService.resetPassword(dto.token, dto.newPassword);
  }

  @Get('me')
  async getMe(@GetUser() user: any): Promise<any> {
    // Implementation in users service
    return user;
  }

  @Post('logout')
  async logout(@GetUser('id') userId: string): Promise<{ message: string }> {
    await this.authService.revokeAllSessions(userId);
    return { message: 'Logged out successfully' };
  }
}
