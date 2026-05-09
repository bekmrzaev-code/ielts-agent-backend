import { registerAs } from '@nestjs/config';

export default registerAs('queue', () => ({
  concurrency: parseInt(process.env.QUEUE_CONCURRENCY || '5', 10),
  attempts: parseInt(process.env.QUEUE_ATTEMPTS || '3', 10),
  backoffDelay: parseInt(process.env.QUEUE_BACKOFF_DELAY || '5000', 10),
  removeOnComplete: true,
  removeOnFail: false,
  defaultJobOptions: {
    attempts: parseInt(process.env.QUEUE_ATTEMPTS || '3', 10),
    backoff: {
      type: 'exponential',
      delay: parseInt(process.env.QUEUE_BACKOFF_DELAY || '5000', 10),
    },
    removeOnComplete: true,
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
  },
}));
