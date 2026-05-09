import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

export class PasswordUtil {
  static async hash(password: string, rounds: number = 10): Promise<string> {
    return bcrypt.hash(password, rounds);
  }

  static async compare(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  static generateSecureRandom(length: number = 32): string {
    return uuidv4().replace(/-/g, '').substring(0, length);
  }
}

export class TokenUtil {
  static generateToken(length: number = 32): string {
    return uuidv4().replace(/-/g, '').substring(0, length);
  }

  static generateVerificationToken(): string {
    return Math.random().toString(36).substring(2, 15) +
           Math.random().toString(36).substring(2, 15);
  }
}

export class DateUtil {
  static getExpiryDate(hours: number): Date {
    const date = new Date();
    date.setHours(date.getHours() + hours);
    return date;
  }

  static isExpired(date: Date): boolean {
    return new Date() > date;
  }

  static getTimestamp(): string {
    return new Date().toISOString();
  }
}

export class PaginationUtil {
  static calculateSkip(page: number, pageSize: number): number {
    return (page - 1) * pageSize;
  }

  static validatePaginationParams(
    page: number,
    pageSize: number,
    maxPageSize: number = 100,
  ): { page: number; pageSize: number } {
    const validPage = Math.max(1, page);
    const validPageSize = Math.min(Math.max(1, pageSize), maxPageSize);
    return { page: validPage, pageSize: validPageSize };
  }
}

export class ValidationUtil {
  static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  static isValidUsername(username: string): boolean {
    // 3-20 chars, alphanumeric and underscore only
    const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
    return usernameRegex.test(username);
  }

  static isValidPassword(password: string): boolean {
    // At least 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return passwordRegex.test(password);
  }
}

export class StringUtil {
  static truncate(str: string, length: number, suffix: string = '...'): string {
    if (str.length <= length) return str;
    return str.substring(0, length - suffix.length) + suffix;
  }

  static capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }

  static generateSlug(str: string): string {
    return str
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}
