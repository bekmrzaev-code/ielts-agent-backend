import { registerAs } from '@nestjs/config';

export default registerAs('storage', () => ({
  provider: process.env.STORAGE_PROVIDER || 'aws-s3', // aws-s3 or cloudflare-r2
  aws: {
    region: process.env.AWS_REGION || 'us-east-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    bucketName: process.env.AWS_S3_BUCKET_NAME || 'ielts-agent-files',
    uploadDir: process.env.AWS_S3_UPLOAD_DIR || 'uploads',
  },
  cloudflare: {
    accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
    accessKeyId: process.env.CLOUDFLARE_ACCESS_KEY_ID,
    secretAccessKey: process.env.CLOUDFLARE_SECRET_ACCESS_KEY,
    bucketName: process.env.CLOUDFLARE_R2_BUCKET || 'ielts-agent-files',
  },
  maxFileSize: 50 * 1024 * 1024, // 50MB
  allowedFileTypes: ['mp3', 'wav', 'pdf', 'txt', 'm4a', 'ogg'],
}));
