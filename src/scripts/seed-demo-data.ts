import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma';
import { ITEM_CATEGORIES } from '../constants/categories';
import { VIT_LOCATIONS } from '../constants/locations';

async function upsertCampus(name: string) {
  const existing = await prisma.campus.findFirst({ where: { name } });
  if (existing) return existing;
  return prisma.campus.create({ data: { name } });
}

async function upsertCategory(campusId: string, name: string) {
  const existing = await prisma.category.findFirst({ where: { campusId, name } });
  if (existing) return existing;
  return prisma.category.create({ data: { campusId, name } });
}

async function upsertLocation(campusId: string, name: string) {
  const existing = await prisma.location.findFirst({ where: { campusId, name } });
  if (existing) return existing;
  return prisma.location.create({ data: { campusId, name } });
}

async function upsertUser(input: {
  email: string;
  name: string;
  role: 'USER' | 'ADMIN';
  campusId: string;
}) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  const password = await bcrypt.hash('password123', 12);

  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: { name: input.name, role: input.role, campusId: input.campusId, password },
    });
  }

  return prisma.user.create({
    data: { email: input.email, name: input.name, role: input.role, campusId: input.campusId, password },
  });
}

async function main() {
  const campus = await upsertCampus('Main Campus');

  // Clear all dependent data first
  await prisma.notification.deleteMany();
  await prisma.handoverRecord.deleteMany();
  await prisma.claimRequest.deleteMany();
  await prisma.matchCandidate.deleteMany();
  await prisma.pickupSlot.deleteMany();
  await prisma.lostReport.deleteMany();
  await prisma.itemReport.deleteMany();
  await prisma.location.deleteMany({ where: { campusId: campus.id } });
  await prisma.category.deleteMany({ where: { campusId: campus.id } });

  console.log('🗑️  Cleared existing data.');

  // Seed all predefined categories
  const categoryMap: Record<string, string> = {};
  for (const catName of ITEM_CATEGORIES) {
    const cat = await upsertCategory(campus.id, catName);
    categoryMap[catName] = cat.id;
  }
  console.log(`✅ Seeded ${ITEM_CATEGORIES.length} categories.`);

  // Seed all VIT Vellore locations
  const locationMap: Record<string, string> = {};
  for (const loc of VIT_LOCATIONS) {
    const l = await upsertLocation(campus.id, loc.name);
    locationMap[loc.name] = l.id;
  }
  console.log(`✅ Seeded ${VIT_LOCATIONS.length} VIT locations.`);

  // Create demo users
  const admin = await upsertUser({
    email: 'admin@campus.local',
    name: 'Campus Admin',
    role: 'ADMIN',
    campusId: campus.id,
  });

  await upsertUser({
    email: 'student@campus.local',
    name: 'Student User',
    role: 'USER',
    campusId: campus.id,
  });

  console.log('✅ Demo users created/updated.');

  // Seed demo found items using canonical categories and VIT locations
  await prisma.itemReport.createMany({
    data: [
      {
        title: 'Black Wildcraft Backpack',
        description: 'Black backpack with two compartments, red zipper, small keychain attached. Contains notebooks and a water bottle.',
        color: 'Black',
        brand: 'Wildcraft',
        status: 'AVAILABLE',
        dateFound: new Date('2026-04-05T15:15:00+05:30'),
        campusId: campus.id,
        categoryId: categoryMap['BAG'],
        locationId: locationMap['Library'],
        reporterId: admin.id,
        images: [],
      },
      {
        title: 'Blue Classmate Notebook',
        description: 'Blue notebook with handwritten notes, name "Jeet" written on the first page. Slightly torn corner.',
        color: 'Blue',
        brand: 'Classmate',
        status: 'AVAILABLE',
        dateFound: new Date('2026-04-04T11:30:00+05:30'),
        campusId: campus.id,
        categoryId: categoryMap['NOTES_BOOKS'],
        locationId: locationMap['SJT'],
        reporterId: admin.id,
        images: [],
      },
      {
        title: 'Silver Milton Water Bottle',
        description: 'Steel water bottle with black cap, small dent near the bottom.',
        color: 'Silver',
        brand: 'Milton',
        status: 'AVAILABLE',
        dateFound: new Date('2026-04-06T13:10:00+05:30'),
        campusId: campus.id,
        categoryId: categoryMap['DAILY_USE_ITEMS'],
        locationId: locationMap['Food Court'],
        reporterId: admin.id,
        images: [],
      },
      {
        title: 'Grey Nike Hoodie',
        description: 'Grey hoodie with front pocket, size medium, slightly faded logo.',
        color: 'Grey',
        brand: 'Nike',
        status: 'AVAILABLE',
        dateFound: new Date('2026-04-03T18:45:00+05:30'),
        campusId: campus.id,
        categoryId: categoryMap['CLOTHING'],
        locationId: locationMap['Sports Ground'],
        reporterId: admin.id,
        images: [],
      },
      {
        title: 'White Apple iPhone Charger',
        description: 'iPhone charger with slightly worn cable, adapter included.',
        color: 'White',
        brand: 'Apple',
        status: 'AVAILABLE',
        dateFound: new Date('2026-04-05T10:20:00+05:30'),
        campusId: campus.id,
        categoryId: categoryMap['ELECTRONICS_ACCESSORIES'],
        locationId: locationMap['TT'],
        reporterId: admin.id,
        images: [],
      },
      {
        title: 'Student ID Card',
        description: 'VIT student ID card found near the main gate.',
        color: 'White',
        brand: 'VIT',
        status: 'AVAILABLE',
        dateFound: new Date('2026-04-07T09:00:00+05:30'),
        campusId: campus.id,
        categoryId: categoryMap['ID_DOCUMENTS'],
        locationId: locationMap['Main Admin Block'],
        reporterId: admin.id,
        images: [],
      },
      {
        title: 'Black Dell Laptop Bag',
        description: 'Laptop bag with charger inside, Dell sticker on the outside.',
        color: 'Black',
        brand: 'Dell',
        status: 'AVAILABLE',
        dateFound: new Date('2026-04-08T14:30:00+05:30'),
        campusId: campus.id,
        categoryId: categoryMap['LAPTOP_DEVICES'],
        locationId: locationMap['SMV'],
        reporterId: admin.id,
        images: [],
      },
    ],
  });

  console.log('✅ Demo items seeded.');
  console.log('\n--- Login Credentials ---');
  console.log('Admin:   admin@campus.local  / password123');
  console.log('Student: student@campus.local / password123');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
