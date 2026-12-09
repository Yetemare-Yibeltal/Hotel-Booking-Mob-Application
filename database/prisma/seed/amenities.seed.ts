import { PrismaClient } from '../../../server/api/src/generated/prisma';

type AmenitySeed = {
  slug: string;
  name: string;
  nameAm: string;
  category: string;
};

const amenities: AmenitySeed[] = [
  { slug: 'free-wifi', name: 'Free Wi-Fi', nameAm: 'ነፃ ዋይ-ፋይ', category: 'CONNECTIVITY' },
  { slug: 'air-conditioning', name: 'Air Conditioning', nameAm: 'አየር ማቀዝቀዣ', category: 'COMFORT' },
  {
    slug: 'private-bathroom',
    name: 'Private Bathroom',
    nameAm: 'የግል መታጠቢያ ቤት',
    category: 'BATHROOM',
  },
  { slug: 'hot-water', name: 'Hot Water', nameAm: 'ሙቅ ውሃ', category: 'BATHROOM' },
  {
    slug: 'flat-screen-tv',
    name: 'Flat-screen TV',
    nameAm: 'ጠፍጣፋ ስክሪን ቴሌቪዥን',
    category: 'ENTERTAINMENT',
  },
  { slug: 'mini-fridge', name: 'Mini Fridge', nameAm: 'ትንሽ ማቀዝቀዣ', category: 'COMFORT' },
  { slug: 'work-desk', name: 'Work Desk', nameAm: 'የሥራ ጠረጴዛ', category: 'COMFORT' },
  { slug: 'wardrobe', name: 'Wardrobe', nameAm: 'ቁም ሳጥን', category: 'COMFORT' },
  { slug: 'room-service', name: 'Room Service', nameAm: 'የክፍል አገልግሎት', category: 'SERVICE' },
  {
    slug: 'daily-housekeeping',
    name: 'Daily Housekeeping',
    nameAm: 'ዕለታዊ የጽዳት አገልግሎት',
    category: 'SERVICE',
  },
  { slug: 'restaurant', name: 'Restaurant', nameAm: 'ምግብ ቤት', category: 'DINING' },
  { slug: 'breakfast', name: 'Breakfast', nameAm: 'ቁርስ', category: 'DINING' },
  { slug: 'swimming-pool', name: 'Swimming Pool', nameAm: 'የመዋኛ ገንዳ', category: 'RECREATION' },
  {
    slug: 'fitness-center',
    name: 'Fitness Center',
    nameAm: 'የአካል ብቃት ማዕከል',
    category: 'RECREATION',
  },
  { slug: 'spa', name: 'Spa', nameAm: 'ስፓ', category: 'RECREATION' },
  { slug: 'conference-room', name: 'Conference Room', nameAm: 'የስብሰባ ክፍል', category: 'BUSINESS' },
  {
    slug: 'airport-shuttle',
    name: 'Airport Shuttle',
    nameAm: 'የአየር ማረፊያ መጓጓዣ',
    category: 'TRANSPORT',
  },
  { slug: 'free-parking', name: 'Free Parking', nameAm: 'ነፃ ማቆሚያ', category: 'TRANSPORT' },
  {
    slug: '24-hour-front-desk',
    name: '24-hour Front Desk',
    nameAm: 'የ24 ሰዓት መቀበያ',
    category: 'SERVICE',
  },
  {
    slug: 'security-cameras',
    name: 'Security Cameras',
    nameAm: 'የደህንነት ካሜራዎች',
    category: 'SAFETY',
  },
];

export async function seedAmenities(prisma: PrismaClient): Promise<void> {
  for (const amenity of amenities) {
    await prisma.amenity.upsert({
      where: { slug: amenity.slug },
      update: {
        name: amenity.name,
        nameAm: amenity.nameAm,
        category: amenity.category,
        isActive: true,
      },
      create: amenity,
    });
  }

  console.log(`Seeded ${amenities.length} hotel amenities.`);
}
