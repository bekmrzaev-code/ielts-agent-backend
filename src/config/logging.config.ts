import { registerAs } from '@nestjs/config';

export default registerAs('logging', () => ({
  level: process.env.LOG_LEVEL || 'debug',
  enableRequestLogging: process.env.ENABLE_REQUEST_LOGGING === 'true',
  logFilePath: process.env.LOG_FILE_PATH || './logs',
  enableConsoleOutput: true,
  enableFileOutput: process.env.NODE_ENV === 'production',
  prettyPrint: process.env.NODE_ENV === 'development',
}));
