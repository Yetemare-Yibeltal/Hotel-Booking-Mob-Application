import type { PrismaClient } from '../../../server/api/src/generated/prisma';

// Platform-level roles. Hotel roles live in the hotel_memberships table.
const PLATFORM_ROLES = [
  { code: 'CUSTOMER', name: 'Customer' },
  { code: 'PLATFORM_ADMIN', name: 'Platform Administrator' },
];

export async function seedRoles(prisma: PrismaClient): Promise<void> {
  for (const role of PLATFORM_ROLES) {
    await prisma.role.upsert({
      where: { code: role.code },
      update: { name: role.name },
      create: role,
    });
  }
  console.log(`Roles ready: ${PLATFORM_ROLES.length}`);
}
