import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create test users
  const testUsers = await Promise.all([
    prisma.user.upsert({
      where: { email: 'student@example.com' },
      update: {},
      create: {
        email: 'student@example.com',
        username: 'student_1',
        passwordHash: await bcrypt.hash('Test@12345', 10),
        firstName: 'John',
        lastName: 'Doe',
        isEmailVerified: true,
        isActive: true,
        profile: {
          create: {
            bio: 'IELTS student',
            timezone: 'UTC',
            language: 'en',
          },
        },
        studentProfile: {
          create: {
            currentBandListening: 6.5,
            currentBandReading: 7.0,
            currentBandWriting: 6.0,
            currentBandSpeaking: 5.5,
            currentBandOverall: 6.25,
            targetBandListening: 8.0,
            targetBandReading: 8.0,
            targetBandWriting: 8.0,
            targetBandSpeaking: 8.0,
            targetBandOverall: 8.0,
            examDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
            examType: 'IELTS_ACADEMIC',
            learningStyle: 'visual',
            studyFrequencyPerWeek: 5,
            dailyStudyMinutes: 60,
            vocabularyLevel: 'intermediate',
            grammarLevel: 'intermediate',
            weakSkills: ['writing', 'speaking'],
            strongSkills: ['reading', 'listening'],
          },
        },
      },
    }),

    prisma.user.upsert({
      where: { email: 'admin@example.com' },
      update: {},
      create: {
        email: 'admin@example.com',
        username: 'admin',
        passwordHash: await bcrypt.hash('Admin@12345', 10),
        firstName: 'Admin',
        lastName: 'User',
        isEmailVerified: true,
        isActive: true,
        profile: {
          create: {
            timezone: 'UTC',
            language: 'en',
          },
        },
      },
    }),
  ]);

  console.log(`✅ Created ${testUsers.length} users`);

  // Create sample essay submissions
  const essays = await Promise.all([
    prisma.essaySubmission.create({
      data: {
        userId: testUsers[0].id,
        essayText: `The graph shows the changes in population across three countries over a 50-year period. 
        In 2000, all three countries had similar populations, around 40 million each. However, by 2050, 
        the trends have diverged significantly. Country A maintained steady growth, reaching approximately 
        60 million. In contrast, Country B experienced rapid growth, reaching 80 million. Meanwhile, 
        Country C declined to just 30 million, likely due to emigration or low birth rates.`,
        wordCount: 98,
        characterCount: 608,
        taskType: 'WRITING_TASK_1',
        topic: 'Population Changes',
        isAnalyzed: false,
      },
    }),

    prisma.essaySubmission.create({
      data: {
        userId: testUsers[0].id,
        essayText: `The question of whether artificial intelligence will replace human workers is increasingly 
        relevant. In my opinion, while AI will certainly change the job market, it will not completely 
        replace humans. Firstly, AI is better suited for routine, repetitive tasks. However, jobs requiring 
        creativity, emotional intelligence, and complex decision-making will remain human-centric. Secondly, 
        history shows that technological advancement creates new jobs even as it eliminates others. The 
        printing press didn't destroy writing; it expanded it. Similarly, AI will likely create new 
        professions we haven't yet imagined. In conclusion, the future lies in human-AI collaboration 
        rather than replacement.`,
        wordCount: 157,
        characterCount: 950,
        taskType: 'WRITING_TASK_2',
        topic: 'Artificial Intelligence and Employment',
        isAnalyzed: false,
      },
    }),
  ]);

  console.log(`✅ Created ${essays.length} essay submissions`);

  // Create sample achievements
  const achievements = await Promise.all([
    prisma.achievement.create({
      data: {
        name: 'Essay Master',
        description: 'Submit 10 essays',
        type: 'VOLUME',
        requirementValue: 10,
        xpReward: 500,
      },
    }),

    prisma.achievement.create({
      data: {
        name: 'Grammar Guru',
        description: 'Perfect grammar on 5 essays',
        type: 'SKILL_MASTERY',
        requirementValue: 5,
        xpReward: 300,
      },
    }),

    prisma.achievement.create({
      data: {
        name: '7-Day Streak',
        description: 'Study 7 days in a row',
        type: 'STREAK',
        requirementValue: 7,
        xpReward: 200,
      },
    }),
  ]);

  console.log(`✅ Created ${achievements.length} achievements`);

  // Create sample prompt templates
  const prompts = await Promise.all([
    prisma.aIPromptTemplate.create({
      data: {
        name: 'IELTS Essay Analysis',
        description: 'Comprehensive IELTS essay evaluation',
        category: 'WRITING_ANALYSIS',
        systemPrompt: `You are an expert IELTS Writing examiner with 20+ years of experience. 
        Analyze the essay using official IELTS criteria and provide a band score (0-9) for:
        1. Task Response
        2. Coherence and Cohesion  
        3. Lexical Resource
        4. Grammatical Range and Accuracy`,
        userPromptTemplate: 'Please analyze this IELTS essay and provide detailed feedback: {essayText}',
        model: 'gpt-4-turbo',
        temperature: 0.7,
        maxTokens: 2000,
      },
    }),

    prisma.aIPromptTemplate.create({
      data: {
        name: 'Exercise Generation',
        description: 'Generate personalized IELTS exercises',
        category: 'EXERCISE_GENERATION',
        systemPrompt: `You are an IELTS curriculum expert. Generate realistic, high-quality exercises 
        that match official IELTS standards and difficulty levels.`,
        userPromptTemplate: 'Generate a {skillArea} exercise at {difficultyLevel} level for topic: {topic}',
        model: 'claude-3-opus-20240229',
        temperature: 0.8,
        maxTokens: 1500,
      },
    }),
  ]);

  console.log(`✅ Created ${prompts.length} AI prompt templates`);

  console.log('🎉 Database seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
