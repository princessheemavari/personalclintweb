export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'princessheemavari@gmail.com')
  .trim()
  .toLowerCase();

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const FOLDER_GRADIENTS = [
  { label: 'Pink Rose', value: 'from-pink-500 to-rose-500' },
  { label: 'Fuchsia Violet', value: 'from-fuchsia-500 to-violet-600' },
  { label: 'Soft Rose', value: 'from-pink-400 to-rose-500' },
  { label: 'Lavender Purple', value: 'from-fuchsia-400 to-purple-500' },
  { label: 'Violet Indigo', value: 'from-violet-400 to-indigo-500' },
  { label: 'Berry Plum', value: 'from-purple-500 to-[#38102c]' },
] as const;

export const DEFAULT_PROFILE = {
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
  mainPhotoUrl: null as string | null,
};

export const DEFAULT_SETTINGS = {
  id: 'main',
  siteTitle: 'Ashini Ashini — Personal Website',
  chatEnabled: true,
  registrationEnabled: true,
  lockedFolderAccess: 'ADMIN_ONLY' as const,
  chatRulesText: [
    'Friendly and respectful chat only — this is a friendship space.',
    'No abusive language, rude words, pressure, or repeated unwanted messages.',
    'No asking for personal address, phone number, passwords, or OTPs.',
    'No spam or advertisements.',
    'No sharing my photos outside without permission.',
    'Admin can block anyone who breaks these rules.',
  ].join('\n'),
};
