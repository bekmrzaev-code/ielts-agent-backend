import appConfig from './app.config';
import databaseConfig from './database.config';
import jwtConfig from './jwt.config';
import redisConfig from './redis.config';
import aiConfig from './ai.config';
import oauthConfig from './oauth.config';
import storageConfig from './storage.config';
import loggingConfig from './logging.config';
import queueConfig from './queue.config';

export const configModules = [
  appConfig,
  databaseConfig,
  jwtConfig,
  redisConfig,
  aiConfig,
  oauthConfig,
  storageConfig,
  loggingConfig,
  queueConfig,
];

export {
  appConfig,
  databaseConfig,
  jwtConfig,
  redisConfig,
  aiConfig,
  oauthConfig,
  storageConfig,
  loggingConfig,
  queueConfig,
};
