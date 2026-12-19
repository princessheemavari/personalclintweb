import { PrismaClient, Role, LockedFolderAccess } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEFAULT_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'princessheemavari@gmail.com').trim().toLowerCase();
const DEFAULT_ADMIN_NAME = (process.env.ADMIN_NAME || 'Ashini Ashini').trim();
const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

const DEFAULT_RULES = [
  'Friendly and respectful chat only — this is a friendship space.',
  'No abusive language, rude words, pressure, or repeated unwanted messages.',
  'No asking for personal address, phone number, passwords, or OTPs.',
  'No spam or advertisements.',
  'No sharing my photos outside without permission.',
  'Admin can block anyone who breaks these rules.',
].join('\n');

const DEFAULT_FOLDERS = [
  {
    name: 'My Favourites',
    description: 'My favourite everyday photos and happy moments.',
    gradient: 'from-pink-500 to-rose-500',
    isLocked: false,
    sortOrder: 0,
  },
  {
    name: 'Modelling',
    description: 'Portraits, outfits, and creative shoots.',
    gradient: 'from-fuchsia-500 to-violet-600',
    isLocked: false,
    sortOrder: 1,
  },
  {
    name: 'Traditional',
    description: 'Sarees, festivals, and family celebration days.',
    gradient: 'from-pink-400 to-rose-500',
    isLocked: false,
    sortOrder: 2,
  },
  {
    name: 'Daily Life',
    description: 'Cafés, college days, friends, and everyday moments.',
    gradient: 'from-fuchsia-400 to-purple-500',
    isLocked: false,
    sortOrder: 3,
  },
  {
    name: 'Travel',
    description: 'Trips, scenic views, and new places I visited.',
    gradient: 'from-violet-400 to-indigo-500',
    isLocked: false,
    sortOrder: 4,
  },
  {
    name: 'Special Moments',
    description: 'Sweet memories kept private for Ashini and approved friends.',
    gradient: 'from-purple-500 to-[#38102c]',
    isLocked: true,
    sortOrder: 5,
  },
];

async function main() {
  console.log('Seeding Ashini Personal Website database...');

  // 1. Seed Profile (never overwrites existing edits if already present)
  await prisma.profile.upsert({
    where: { id: 'main' },
    update: {},
    create: {
      id: 'main',
      name: 'Ashini Ashini',
      tagline: 'A friendly corner for new friendships, everyday stories, and normal happy photos.',
      bio: "Hello! I'm Ashini from Coimbatore, Tamil Nadu. I studied at PSG College of Arts and Science and made this little space for friendly chats, sharing everyday moments, and making genuine friends. Come say hi!",
      city: 'Coimbatore, Tamil Nadu, India',
      college: 'PSG College of Arts and Science',
      languages: 'Tamil, English',
      interests: 'Photography, cafés, music, travel, traditional outfits, movies, friendly chats',
      email: 'princessheemavari@gmail.com',
      facebook: 'https://www.facebook.com/61596980470138',
      instagram: '',
      mainPhotoUrl: null,
      mainPhotoStorageKey: null,
    },
  });

  // 2. Seed Site Settings
  await prisma.siteSettings.upsert({
    where: { id: 'main' },
    update: {},
    create: {
      id: 'main',
      siteTitle: 'Ashini Ashini — Personal Website',
      chatEnabled: true,
      registrationEnabled: true,
      lockedFolderAccess: LockedFolderAccess.ADMIN_ONLY,
      chatRulesText: DEFAULT_RULES,
    },
  });

  // 3. Seed default folders if none exist (NO stock images!)
  const existingFolders = await prisma.folder.count();
  if (existingFolders === 0) {
    for (const folder of DEFAULT_FOLDERS) {
      await prisma.folder.create({ data: folder });
    }
    console.log(`Created ${DEFAULT_FOLDERS.length} default empty photo folders.`);
  } else {
    console.log(`Skipped folders seed (${existingFolders} folder(s) already exist).`);
  }

  // 4. Create the single ADMIN account if ADMIN_PASSWORD is provided
  const existingAdmin = await prisma.user.findUnique({
    where: { email: DEFAULT_ADMIN_EMAIL },
  });

  if (!existingAdmin) {
    if (!DEFAULT_ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD.length < 10) {
      console.warn(
        'WARNING: ADMIN_PASSWORD is missing or shorter than 10 characters in your .env file. ' +
          'Admin user was NOT created yet. Set ADMIN_PASSWORD in .env and re-run "npm run db:seed".'
      );
      return;
    }

    const passwordHash = await bcrypt.hash(DEFAULT_ADMIN_PASSWORD, 12);
    await prisma.user.create({
      data: {
        name: DEFAULT_ADMIN_NAME,
        email: DEFAULT_ADMIN_EMAIL,
        passwordHash,
        role: Role.ADMIN,
        isBlocked: false,
        isApprovedForLocked: true,
        emailVerified: new Date(),
      },
    });
    console.log(`Created single ADMIN user: ${DEFAULT_ADMIN_EMAIL}`);
  } else {
    // Ensure only the configured email stays ADMIN
    if (existingAdmin.role !== Role.ADMIN) {
      await prisma.user.update({
        where: { id: existingAdmin.id },
        data: { role: Role.ADMIN, isApprovedForLocked: true },
      });
    }
    console.log(`Admin user already exists: ${DEFAULT_ADMIN_EMAIL} (password kept unchanged).`);
  }

  console.log('Seed finished successfully!');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
