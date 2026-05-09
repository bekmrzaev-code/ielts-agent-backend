import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { BaseRepository } from './base.repository';
import { User } from '@prisma/client';

@Injectable()
export class UserRepository extends BaseRepository<User> {
  protected model = this.prisma.user;

  constructor(prisma: PrismaService) {
    super(prisma);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.model.findUnique({
      where: { email },
      include: {
        profile: true,
        studentProfile: true,
      },
    });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.model.findUnique({
      where: { username },
      include: {
        profile: true,
        studentProfile: true,
      },
    });
  }

  async findByGoogleId(googleId: string): Promise<User | null> {
    return this.model.findUnique({
      where: { googleId },
      include: {
        profile: true,
        studentProfile: true,
      },
    });
  }

  async findActiveUsers(): Promise<User[]> {
    return this.model.findMany({
      where: {
        isActive: true,
        isSuspended: false,
      },
    });
  }

  async findByEmailVerificationToken(token: string): Promise<User | null> {
    return this.model.findFirst({
      where: {
        emailVerificationToken: token,
        emailVerificationExpiresAt: {
          gt: new Date(),
        },
      },
    });
  }

  async findByPasswordResetToken(token: string): Promise<User | null> {
    return this.model.findFirst({
      where: {
        passwordResetToken: token,
        passwordResetExpiresAt: {
          gt: new Date(),
        },
      },
    });
  }

  async countNewUsersThisMonth(): Promise<number> {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    return this.model.count({
      where: {
        createdAt: {
          gte: startOfMonth,
        },
      },
    });
  }

  async getActiveSessionsCount(userId: string): Promise<number> {
    return this.prisma.session.count({
      where: {
        userId,
        isActive: true,
        expiresAt: {
          gt: new Date(),
        },
      },
    });
  }
}
