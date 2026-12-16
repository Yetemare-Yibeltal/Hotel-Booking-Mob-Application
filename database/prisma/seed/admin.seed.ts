import { hash } from 'bcryptjs';
import type { PrismaClient } from '../../../server/api/src/generated/prisma';

export async function seedAdmin(prisma: PrismaClient): Promise<void> {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password) {
    console.log('Admin skipped: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in database/.env');
    return;
  }

  if (password.length < 12) {
    throw new Error('SEED_ADMIN_PASSWORD must have at least 12 characters');
  }

  const passwordHash = await hash(password, 12);

  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      emailVerifiedAt: new Date(),
      isActive: true,
      deletedAt: null,
    },
    create: {
      email,
      passwordHash,
      fullName: 'Platform Administrator',
      emailVerifiedAt: new Date(),
      isActive: true,
    },
  });

  const role = await prisma.role.findUniqueOrThrow({
    where: { code: 'PLATFORM_ADMIN' },
  });

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: admin.id,
        roleId: role.id,
      },
    },
    update: {},
    create: {
      userId: admin.id,
      roleId: role.id,
    },
  });

  console.log(`Platform administrator ready: ${email}`);
}
