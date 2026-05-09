import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';

export class InvalidCredentialsException extends UnauthorizedException {
  constructor(message: string = 'Invalid credentials') {
    super({
      message,
      error: 'INVALID_CREDENTIALS',
    });
  }
}

export class EmailNotVerifiedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Email is not verified',
      error: 'EMAIL_NOT_VERIFIED',
    });
  }
}

export class UserAlreadyExistsException extends ConflictException {
  constructor(field: string = 'user') {
    super({
      message: `${field} already exists`,
      error: 'RESOURCE_ALREADY_EXISTS',
    });
  }
}

export class ResourceNotFoundException extends NotFoundException {
  constructor(resource: string = 'Resource') {
    super({
      message: `${resource} not found`,
      error: 'RESOURCE_NOT_FOUND',
    });
  }
}

export class InvalidInputException extends BadRequestException {
  constructor(details: string | Record<string, any>) {
    super({
      message: 'Invalid input',
      error: 'INVALID_INPUT',
      details,
    });
  }
}

export class InsufficientPermissionsException extends ForbiddenException {
  constructor() {
    super({
      message: 'Insufficient permissions',
      error: 'INSUFFICIENT_PERMISSIONS',
    });
  }
}

export class AIServiceException extends InternalServerErrorException {
  constructor(message: string = 'AI service error', details?: any) {
    super({
      message,
      error: 'AI_SERVICE_ERROR',
      details,
    });
  }
}

export class StorageException extends InternalServerErrorException {
  constructor(message: string = 'Storage service error') {
    super({
      message,
      error: 'STORAGE_ERROR',
    });
  }
}

export class RateLimitException extends UnprocessableEntityException {
  constructor(message: string = 'Too many requests') {
    super({
      message,
      error: 'RATE_LIMIT_EXCEEDED',
    });
  }
}

export class DatabaseException extends InternalServerErrorException {
  constructor(message: string = 'Database error') {
    super({
      message,
      error: 'DATABASE_ERROR',
    });
  }
}
