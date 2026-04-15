require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const argon2 = require('argon2');

const prisma = new PrismaClient();

async function hash(pw) {
  return argon2.hash(pw, { type: argon2.argon2id });
}

async function main() {
  console.log('Seeding database...');

  // pgvector extension must exist before any vector columns can be used.
  await prisma.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS vector');
  console.log('Ensured pgvector extension is enabled.');

  // ---- Platform admin ----
  const adminEmail = process.env.SEED_PLATFORM_ADMIN_EMAIL || 'admin@docintel.com';
  const adminPassword = process.env.SEED_PLATFORM_ADMIN_PASSWORD || 'Admin@123';

  let adminUser = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!adminUser) {
    adminUser = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await hash(adminPassword),
        name: 'Platform Administrator',
        platformRole: 'PLATFORM_ADMIN',
        isActive: true,
      },
    });
    console.log(`Created platform admin: ${adminEmail} / ${adminPassword}`);
  } else {
    console.log('Platform admin already exists, skipping.');
  }

  // ---- Demo workspace + demo user ----
  const demoEmail = 'demo@acme.com';
  let demoUser = await prisma.user.findUnique({ where: { email: demoEmail } });
  if (!demoUser) {
    demoUser = await prisma.user.create({
      data: {
        email: demoEmail,
        passwordHash: await hash('Demo@1234'),
        name: 'Dana Demo',
        platformRole: 'USER',
        memberships: {
          create: {
            role: 'OWNER',
            workspace: {
              create: {
                name: 'Acme Corp',
                slug: 'acme-corp',
                plan: 'PRO',
                monthlyDocumentQuota: 200,
                monthlyChatMessageQuota: 2000,
              },
            },
          },
        },
      },
      include: { memberships: { include: { workspace: true } } },
    });
    console.log(`Created demo user: ${demoEmail} / Demo@1234 (workspace: Acme Corp)`);

    // A second member so the team/RBAC screens have something to show
    const memberEmail = 'analyst@acme.com';
    const workspaceId = demoUser.memberships[0].workspaceId;
    const existingMember = await prisma.user.findUnique({ where: { email: memberEmail } });
    if (!existingMember) {
      await prisma.user.create({
        data: {
          email: memberEmail,
          passwordHash: await hash('Analyst@1234'),
          name: 'Alex Analyst',
          platformRole: 'USER',
          memberships: { create: { role: 'MEMBER', workspaceId } },
        },
      });
      console.log(`Created demo team member: ${memberEmail} / Analyst@1234`);
    }
  } else {
    console.log('Demo user already exists, skipping.');
  }

  console.log('Seeding complete.');
  console.log('\nNote: no documents were seeded since processing requires a live OPENAI_API_KEY.');
  console.log('Log in and upload a PDF/DOCX through the UI to see the full pipeline run.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
