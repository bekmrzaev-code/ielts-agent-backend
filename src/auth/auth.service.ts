import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UserRepository } from '../database/repositories/user.repository';
import {
  SignUpDto,
  LoginDto,
  AuthResponseDto,
  RefreshTokenDto,
} from './dto/auth.dto';
import {
  InvalidCredentialsException,
  UserAlreadyExistsException,
  ResourceNotFoundException,
} from '../common/exceptions/custom.exceptions';
import {
  PasswordUtil,
  TokenUtil,
  DateUtil,
  ValidationUtil,
} from '../common/utils';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private userRepository: UserRepository,
    private jwtService: JwtService,
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {}

  // ============================================
  // SIGNUP
  // ============================================

  async signup(dto: SignUpDto): Promise<AuthResponseDto> {
    // Validate input
    if (!ValidationUtil.isValidEmail(dto.email)) {
      throw new InvalidCredentialsException('Invalid email format');
    }

    // Check if user already exists
    const existingUserByEmail = await this.userRepository.findByEmail(dto.email);
    if (existingUserByEmail) {
      throw new UserAlreadyExistsException('Email');
    }

    const existingUserByUsername = await this.userRepository.findByUsername(
      dto.username,
    );
    if (existingUserByUsername) {
      throw new UserAlreadyExistsException('Username');
    }

    // Hash password
    const passwordHash = await PasswordUtil.hash(dto.password);

    // Generate email verification token
    const emailVerificationToken = TokenUtil.generateVerificationToken();
    const emailVerificationExpiresAt = DateUtil.getExpiryDate(24); // 24 hours

    // Create user
    const user = await this.userRepository.create({
      email: dto.email,
      username: dto.username,
      passwordHash,
      firstName: dto.firstName,
      lastName: dto.lastName,
      emailVerificationToken,
      emailVerificationExpiresAt,
    });

    // TODO: Send verification email
    // await this.emailService.sendVerificationEmail(user.email, emailVerificationToken);

    // Create student profile
    await this.prisma.studentProfile.create({
      data: {
        userId: user.id,
      },
    });

    // Generate tokens
    const tokens = await this.generateTokens(user.id);

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    };
  }

  // ============================================
  // LOGIN
  // ============================================

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    // Find user by email or username
    let user = await this.userRepository.findByEmail(dto.username);

    if (!user) {
      user = await this.userRepository.findByUsername(dto.username);
    }

    if (!user) {
      throw new InvalidCredentialsException();
    }

    // Verify password
    const isPasswordValid = await PasswordUtil.compare(
      dto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new InvalidCredentialsException();
    }

    // Check if account is active
    if (!user.isActive || user.isSuspended) {
      throw new InvalidCredentialsException('Account is not active');
    }

    // Update last login
    await this.userRepository.update(user.id, {
      lastLoginAt: new Date(),
    });

    // Generate tokens
    const tokens = await this.generateTokens(user.id);

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    };
  }

  // ============================================
  // TOKEN MANAGEMENT
  // ============================================

  async generateTokens(
    userId: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const jwtConfig = this.configService.get('jwt');

    const payload = { sub: userId, iat: Date.now() };

    const accessToken = this.jwtService.sign(payload, {
      secret: jwtConfig.secret,
      expiresIn: jwtConfig.expiresIn,
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: jwtConfig.refreshSecret,
      expiresIn: jwtConfig.refreshExpiresIn,
    });

    // Store refresh token in database
    const expiresAt = DateUtil.getExpiryDate(7 * 24); // 7 days

    await this.prisma.refreshToken.create({
      data: {
        userId,
        token: refreshToken,
        expiresAt,
      },
    });

    return { accessToken, refreshToken };
  }

  async refreshAccessToken(dto: RefreshTokenDto): Promise<{
    accessToken: string;
  }> {
    const jwtConfig = this.configService.get('jwt');

    try {
      const payload = this.jwtService.verify(dto.refreshToken, {
        secret: jwtConfig.refreshSecret,
      });

      // Check if refresh token exists and is not revoked
      const refreshToken = await this.prisma.refreshToken.findUnique({
        where: { token: dto.refreshToken },
      });

      if (!refreshToken || refreshToken.isRevoked) {
        throw new InvalidCredentialsException('Refresh token is invalid or revoked');
      }

      // Check if token is expired
      if (new Date() > refreshToken.expiresAt) {
        throw new InvalidCredentialsException('Refresh token has expired');
      }

      // Generate new access token
      const newPayload = { sub: payload.sub, iat: Date.now() };

      const accessToken = this.jwtService.sign(newPayload, {
        secret: jwtConfig.secret,
        expiresIn: jwtConfig.expiresIn,
      });

      return { accessToken };
    } catch (err) {
      throw new InvalidCredentialsException('Invalid refresh token');
    }
  }

  // ============================================
  // EMAIL VERIFICATION
  // ============================================

  async verifyEmail(token: string): Promise<{ message: string }> {
    const user = await this.userRepository.findByEmailVerificationToken(token);

    if (!user) {
      throw new ResourceNotFoundException('Verification token');
    }

    await this.userRepository.update(user.id, {
      isEmailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpiresAt: null,
    });

    return { message: 'Email verified successfully' };
  }

  // ============================================
  // PASSWORD RESET
  // ============================================

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      // For security, don't reveal if email exists
      return { message: 'If an account exists, a reset link will be sent' };
    }

    const resetToken = TokenUtil.generateToken();
    const resetExpiresAt = DateUtil.getExpiryDate(1); // 1 hour

    await this.userRepository.update(user.id, {
      passwordResetToken: resetToken,
      passwordResetExpiresAt: resetExpiresAt,
    });

    // TODO: Send reset email
    // await this.emailService.sendPasswordResetEmail(user.email, resetToken);

    return { message: 'Password reset link sent to email' };
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const user = await this.userRepository.findByPasswordResetToken(token);

    if (!user) {
      throw new ResourceNotFoundException('Password reset token');
    }

    const passwordHash = await PasswordUtil.hash(newPassword);

    await this.userRepository.update(user.id, {
      passwordHash,
      passwordResetToken: null,
      passwordResetExpiresAt: null,
    });

    return { message: 'Password reset successfully' };
  }

  // ============================================
  // SESSION MANAGEMENT
  // ============================================

  async createSession(
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<string> {
    const token = TokenUtil.generateToken();
    const expiresAt = DateUtil.getExpiryDate(24); // 24 hours

    const session = await this.prisma.session.create({
      data: {
        userId,
        token,
        expiresAt,
        ipAddress,
        userAgent,
      },
    });

    return session.token;
  }

  async validateSession(sessionToken: string): Promise<{ userId: string } | null> {
    const session = await this.prisma.session.findUnique({
      where: { token: sessionToken },
    });

    if (
      !session ||
      !session.isActive ||
      new Date() > session.expiresAt
    ) {
      return null;
    }

    // Update last activity
    await this.prisma.session.update({
      where: { id: session.id },
      data: { lastActivityAt: new Date() },
    });

    return { userId: session.userId };
  }

  async revokeSession(sessionToken: string): Promise<void> {
    await this.prisma.session.update({
      where: { token: sessionToken },
      data: { isActive: false },
    });
  }

  async revokeAllSessions(userId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { userId },
      data: { isActive: false },
    });
  }
}
