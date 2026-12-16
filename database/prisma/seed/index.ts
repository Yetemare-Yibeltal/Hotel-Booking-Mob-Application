import { PrismaClient } from '../../../server/api/src/generated/prisma';
import { seedAdmin } from './admin.seed';
import { seedAmenities } from './amenities.seed';
import { seedDevelopmentHotels } from './development.seed';
import { seedRoles } from './roles.seed';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The development seed must not run in production');
  }

  if (process.env.SEED_ADMIN_ONLY === 'true') {
    await seedRoles(prisma);
    await seedAdmin(prisma);
    return;
  }

  await seedRoles(prisma);
  await seedAmenities(prisma);
  await seedAdmin(prisma);
  await seedDevelopmentHotels(prisma);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
