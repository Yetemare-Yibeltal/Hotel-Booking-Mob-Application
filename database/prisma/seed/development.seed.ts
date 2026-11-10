import type { PrismaClient } from '../../../server/api/src/generated/prisma';

// DEVELOPMENT DATA ONLY. Every price, address and room number here is a placeholder.
// Real hotel information must come from each hotel.
const PLACEHOLDER = 'PLACEHOLDER: to be confirmed by the hotel.';

type RoomTypeSeed = {
  name: string;
  nameAm: string;
  basePriceMinor: number; // santim (100 santim = 1 ETB)
  maxAdults: number;
  maxChildren: number;
  rooms: string[];
};

type HotelSeed = {
  slug: string;
  name: string;
  nameAm: string;
  status: 'DRAFT' | 'ACTIVE';
  city: string | null;
  roomTypes: RoomTypeSeed[];
};

const HOTELS: HotelSeed[] = [
  {
    slug: 'grace-hotel',
    name: 'Grace Hotel',
    nameAm: 'ግሬስ ሆቴል',
    status: 'DRAFT', // not public until the hotel approves its listing
    city: null,
    roomTypes: [
      {
        name: 'Single',
        nameAm: 'ነጠላ ክፍል',
        basePriceMinor: 100000,
        maxAdults: 1,
        maxChildren: 0,
        rooms: [],
      },
      {
        name: 'Double',
        nameAm: 'ባለ ሁለት አልጋ ክፍል',
        basePriceMinor: 150000,
        maxAdults: 2,
        maxChildren: 1,
        rooms: [],
      },
      {
        name: 'Premium',
        nameAm: 'ፕሪሚየም ክፍል',
        basePriceMinor: 200000,
        maxAdults: 2,
        maxChildren: 2,
        rooms: [],
      },
      {
        name: 'Suite',
        nameAm: 'ስዊት ክፍል',
        basePriceMinor: 300000,
        maxAdults: 3,
        maxChildren: 2,
        rooms: [],
      },
      {
        name: 'VVIP',
        nameAm: 'ቪቪአይፒ ክፍል',
        basePriceMinor: 400000,
        maxAdults: 3,
        maxChildren: 2,
        rooms: [],
      },
    ],
  },
  {
    slug: 'demo-hotel-one',
    name: 'Demo Hotel One',
    nameAm: 'ናሙና ሆቴል አንድ',
    status: 'ACTIVE',
    city: 'Addis Ababa',
    roomTypes: [
      {
        name: 'Standard',
        nameAm: 'መደበኛ ክፍል',
        basePriceMinor: 120000,
        maxAdults: 2,
        maxChildren: 1,
        rooms: ['101', '102', '103'],
      },
      {
        name: 'Deluxe',
        nameAm: 'ዴሉክስ ክፍል',
        basePriceMinor: 220000,
        maxAdults: 2,
        maxChildren: 2,
        rooms: ['201', '202'],
      },
    ],
  },
  {
    slug: 'demo-hotel-two',
    name: 'Demo Hotel Two',
    nameAm: 'ናሙና ሆቴል ሁለት',
    status: 'ACTIVE',
    city: 'Bahir Dar',
    roomTypes: [
      {
        name: 'Single',
        nameAm: 'ነጠላ ክፍል',
        basePriceMinor: 90000,
        maxAdults: 1,
        maxChildren: 0,
        rooms: ['11', '12'],
      },
      {
        name: 'Family',
        nameAm: 'የቤተሰብ ክፍል',
        basePriceMinor: 250000,
        maxAdults: 4,
        maxChildren: 2,
        rooms: ['21', '22'],
      },
    ],
  },
];

export async function seedDevelopmentHotels(prisma: PrismaClient): Promise<void> {
  for (const h of HOTELS) {
    const hotel = await prisma.hotel.upsert({
      where: { slug: h.slug },
      update: {},
      create: {
        slug: h.slug,
        name: h.name,
        nameAm: h.nameAm,
        description: PLACEHOLDER,
        status: h.status,
        city: h.city,
        country: 'ET',
      },
    });

    for (const t of h.roomTypes) {
      const roomType = await prisma.roomType.upsert({
        where: { hotelId_name: { hotelId: hotel.id, name: t.name } },
        update: {},
        create: {
          hotelId: hotel.id,
          name: t.name,
          nameAm: t.nameAm,
          description: `${PLACEHOLDER} Price is a placeholder, not the real rate.`,
          basePriceMinor: t.basePriceMinor,
          maxAdults: t.maxAdults,
          maxChildren: t.maxChildren,
        },
      });

      for (const roomNumber of t.rooms) {
        await prisma.room.upsert({
          where: { hotelId_roomNumber: { hotelId: hotel.id, roomNumber } },
          update: {},
          create: { hotelId: hotel.id, roomTypeId: roomType.id, roomNumber },
        });
      }
    }
    console.log(`Hotel ready: ${h.name} (${h.status})`);
  }
}
