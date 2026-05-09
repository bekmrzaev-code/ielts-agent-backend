import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as helmet from 'helmet';
import * as compression from 'compression';
import * as cors from 'cors';
import { AppModule } from './app.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { PrismaService } from './database/prisma.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const appConfig = configService.get('app');
  const prismaService = app.get(PrismaService);

  // ============================================
  // SECURITY MIDDLEWARE
  // ============================================

  // Helmet for security headers
  app.use(helmet());

  // CORS configuration
  app.use(
    cors({
      origin: process.env.NODE_ENV === 'production'
        ? process.env.CORS_ORIGIN?.split(',') || ['https://ielts-agent.com']
        : '*',
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization'],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    }),
  );

  // Compression middleware
  app.use(compression());

  // ============================================
  // GLOBAL CONFIGURATION
  // ============================================

  // API prefix
  app.setGlobalPrefix(appConfig.apiPrefix);

  // Versioning
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  // Global validation pipe with DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Global Guards
  app.useGlobalGuards(new JwtAuthGuard(app.get('JwtService'), configService, app.get('Reflector')));

  // Global Interceptors
  app.useGlobalInterceptors(
    new ResponseInterceptor(),
    new LoggingInterceptor(),
  );

  // ============================================
  // GRACEFUL SHUTDOWN
  // ============================================

  // Enable graceful shutdown
  await prismaService.enableShutdownHooks(app);

  // Handle process signals for graceful shutdown
  process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down gracefully...');
    await app.close();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    console.log('SIGINT received, shutting down gracefully...');
    await app.close();
    process.exit(0);
  });

  // ============================================
  // START SERVER
  // ============================================

  const port = appConfig.port;
  const nodeEnv = appConfig.nodeEnv;

  await app.listen(port, '0.0.0.0', () => {
    console.log(`
    ╔════════════════════════════════════════════════╗
    ║     IELTS Agent Backend Started              ║
    ╠════════════════════════════════════════════════╣
    ║ Environment: ${nodeEnv.padEnd(40)}║
    ║ Port: ${port.toString().padEnd(42)}║
    ║ API Prefix: ${appConfig.apiPrefix.padEnd(38)}║
    ║ Version: ${appConfig.version.padEnd(39)}║
    ╚════════════════════════════════════════════════╝
    `);
  });
}

bootstrap().catch(err => {
  console.error('Failed to start application:', err);
  process.exit(1);
});

