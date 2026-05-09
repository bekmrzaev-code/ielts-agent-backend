# IELTS Agent Backend

A production-grade, AI-powered backend for an intelligent personalized IELTS learning platform. Built with NestJS, TypeScript, PostgreSQL with pgvector, Redis, and BullMQ.

## 🚀 Features

- **AI-Powered Analysis**: Essay and speaking evaluation using OpenAI + Anthropic
- **Intelligent Learning System**: Adaptive study plans based on performance
- **AI Memory + RAG**: Learns from user mistakes to personalize feedback
- **Real-time Gamification**: XP, streaks, achievements, leaderboards
- **Background Job Processing**: Async analysis with BullMQ
- **Vector Search**: Semantic search for similar mistakes using pgvector
- **Multi-provider AI**: Automatic routing between OpenAI and Anthropic
- **Production-Ready**: Built like a Silicon Valley startup

## 📋 Tech Stack

- **Runtime**: Node.js 20+
- **Framework**: NestJS 11
- **Language**: TypeScript 5
- **Database**: PostgreSQL 16 + pgvector
- **Cache**: Redis 7
- **Queue**: BullMQ
- **AI APIs**: OpenAI, Anthropic
- **ORM**: Prisma
- **Auth**: JWT + Google OAuth
- **Storage**: AWS S3 / Cloudflare R2

## 🏗️ Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for comprehensive architecture documentation including:
- System design and module breakdown
- Database schema and relationships
- AI orchestration strategy
- Scaling approach for millions of users
- Security best practices
- Caching and queue strategies

## 📦 Prerequisites

- Node.js 20+
- Docker & Docker Compose (for local development)
- PostgreSQL 16
- Redis 7
- OpenAI API key
- Anthropic API key (optional)

## 🛠️ Installation

### 1. Clone & Install Dependencies

```bash
cd backend
npm install
```

### 2. Setup Environment Variables

```bash
cp .env.example .env
```

Edit `.env`:
```
NODE_ENV=development
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ielts_agent_db
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret-key
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
```

### 3. Start Services with Docker

```bash
# Start PostgreSQL, Redis, and create network
docker-compose up -d
```

### 4. Initialize Database

```bash
# Generate Prisma Client
npx prisma generate

# Run migrations
npx prisma migrate dev --name init

# Seed test data
npm run db:seed
```

### 5. Start Development Server

```bash
npm run start:dev
```

Server runs at `http://localhost:3000`

## 📚 API Documentation

### Authentication Endpoints

#### Signup
```bash
POST /api/v1/auth/signup
Content-Type: application/json

{
  "email": "user@example.com",
  "username": "john_doe",
  "password": "SecurePass@123",
  "firstName": "John",
  "lastName": "Doe"
}

Response:
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc...",
  "user": {
    "id": "user-uuid",
    "email": "user@example.com",
    "username": "john_doe"
  }
}
```

#### Login
```bash
POST /api/v1/auth/login
Content-Type: application/json

{
  "username": "john_doe",
  "password": "SecurePass@123"
}
```

#### Refresh Token
```bash
POST /api/v1/auth/refresh-token
Content-Type: application/json

{
  "refreshToken": "eyJhbGc..."
}

Response:
{
  "accessToken": "eyJhbGc..."
}
```

### Writing Analysis Endpoints

#### Submit Essay
```bash
POST /api/v1/writing/submit-essay
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "essayText": "Your essay content...",
  "wordCount": 350,
  "taskType": "WRITING_TASK_2",
  "topic": "Technology and Society"
}

Response:
{
  "id": "essay-uuid",
  "isAnalyzed": false,
  "analyzedAt": null,
  "status": "Analyzing..."
}

// After ~30-60 seconds:
{
  "id": "essay-uuid",
  "isAnalyzed": true,
  "estimatedBandScore": 7.0,
  "grammarScore": 7.5,
  "coherenceScore": 7.0,
  "lexicalScore": 6.5,
  "taskResponseScore": 7.0,
  "sentenceCorrections": [...],
  "personalizedTips": [...]
}
```

#### Get Essay Stats
```bash
GET /api/v1/writing/stats
Authorization: Bearer <accessToken>

Response:
{
  "totalEssaysSubmitted": 5,
  "averageBandScore": 6.8,
  "averageGrammarScore": 7.1,
  "averageCoherenceScore": 6.5,
  "averageLexicalScore": 6.4
}
```

## 🔄 Request/Response Format

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "timestamp": "2024-05-09T10:30:00Z",
  "path": "/api/v1/writing/stats"
}
```

### Error Response
```json
{
  "success": false,
  "error": "INVALID_INPUT",
  "message": "Essay must be between 150-400 words",
  "statusCode": 400,
  "timestamp": "2024-05-09T10:30:00Z"
}
```

## 🗄️ Database Schema

### Key Tables

**User**: User account information, authentication details, OAuth integration

**StudentProfile**: Current IELTS band scores, target scores, exam date, learning preferences

**EssaySubmission**: Essay content, analysis results, band scores, corrections, vector embeddings

**SpeakingRecording**: Audio file reference, transcription, analysis results, fluency metrics

**MistakeRecord**: User mistakes with context, semantic embeddings, learning notes

**StudyPlan**: Personalized learning roadmap with modules and exercises

**Gamification**: UserAchievement, DailyStreak, XPHistory

See `prisma/schema.prisma` for full schema.

## 🚀 Deployment

### Docker Build

```bash
docker build -t ielts-agent-backend:1.0.0 .
docker push ielts-agent-backend:1.0.0
```

### AWS Deployment

```bash
# Using AWS CDK or manual deployment
# 1. Create RDS PostgreSQL with pgvector
# 2. Create ElastiCache Redis cluster
# 3. Deploy ECS task
```

## 📊 Queue Monitoring

```bash
curl http://localhost:3000/api/v1/admin/queue/stats
```

## 📈 Performance

- Authentication: **~50ms**
- Essay analysis: **30-60 seconds** (async)
- Cache hit: **<5ms**
- Database query: **~20ms**

## 💰 Cost Estimation

For 10,000 active users:
- Monthly Infrastructure: ~$4,300
- Monthly AI APIs: ~$5,500
- **TOTAL: ~$9,800 (~$1 per user)**

## 🔐 Security Features

- ✅ JWT authentication with refresh tokens
- ✅ Input validation on all endpoints
- ✅ SQL injection prevention (Prisma ORM)
- ✅ Rate limiting (100 requests/minute)
- ✅ CORS with frontend whitelist
- ✅ Helmet security headers
- ✅ HTTPS enforcement in production
- ✅ Audit logging for admin actions

## 📝 Available Commands

```bash
npm run start          # Production start
npm run start:dev      # Watch mode development
npm start:prod         # Optimized production

npm run build          # Compile TypeScript
npm run lint           # ESLint check & fix

npm test               # Unit tests
npm run test:e2e       # End-to-end tests
npm run test:cov       # Coverage report

npm run db:generate    # Generate Prisma client
npm run db:migrate     # Create migration
npm run db:push        # Push schema to dev DB
npm run db:seed        # Seed test data
npm run db:studio      # Open Prisma Studio
npm run db:reset       # Reset database (dev only)

npm run format         # Prettier format
```

## 🆘 Troubleshooting

### Database Connection Error
```bash
docker-compose logs postgres-pgvector
psql $DATABASE_URL -c "SELECT 1"
```

### Redis Connection Error
```bash
docker-compose logs redis
redis-cli ping
```

### Port Already in Use
```bash
lsof -i :3000
kill -9 <PID>
```

## 📚 Additional Resources

- [NestJS Documentation](https://docs.nestjs.com)
- [Prisma Documentation](https://www.prisma.io/docs)
- [PostgreSQL pgvector](https://github.com/pgvector/pgvector)
- [BullMQ Documentation](https://docs.bullmq.io)
- [OpenAI API Reference](https://platform.openai.com/docs)
- [Anthropic API Reference](https://docs.anthropic.com)

## 📄 License

Proprietary - All Rights Reserved

---

**Built with ❤️ by the IELTS Agent Team**

$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
# ielts-agent-backend
