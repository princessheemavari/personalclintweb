import { z } from 'zod';

const safeHttpOrEmpty = z
  .string()
  .max(500)
  .transform((v) => v.trim())
  .refine(
    (v) => v === '' || /^https?:\/\//i.test(v),
    'Please enter a valid link starting with http:// or https://'
  );

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(60, 'Name must be 60 characters or fewer.'),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.').max(120),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(100, 'Password is too long.'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.').max(100),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(20, 'Invalid reset token.').max(200),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(100, 'Password is too long.'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z
    .string()
    .min(10, 'New admin password must be at least 10 characters.')
    .max(100, 'Password is too long.'),
});

export const messageSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Please type a message.')
    .max(1500, 'Message is too long (maximum 1500 characters).'),
});

const safeHttpUrlNullable = z
  .string()
  .trim()
  .max(1000)
  .transform((v) => (v === '' ? null : v))
  .refine(
    (v) => v === null || /^https?:\/\//i.test(v),
    'Image URL must start with http:// or https://'
  )
  .nullable()
  .optional();

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, 'Name is required.').max(80),
  tagline: z.string().trim().min(2, 'Tagline is required.').max(220),
  bio: z.string().trim().min(5, 'Bio is required.').max(1500),
  city: z.string().trim().min(2, 'City is required.').max(120),
  college: z.string().trim().min(2, 'College is required.').max(160),
  languages: z.string().trim().max(200),
  interests: z.string().trim().max(400),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.').max(120),
  facebook: safeHttpOrEmpty,
  instagram: z.string().trim().max(200),
  mainPhotoUrl: safeHttpUrlNullable,
  mainPhotoStorageKey: z.string().trim().max(300).nullable().optional(),
});

export const settingsUpdateSchema = z.object({
  siteTitle: z.string().trim().min(2, 'Website title is required.').max(100),
  chatEnabled: z.boolean(),
  registrationEnabled: z.boolean(),
  lockedFolderAccess: z.enum(['ADMIN_ONLY', 'APPROVED_VISITORS']),
  chatRulesText: z.string().trim().min(5, 'Please keep at least one rule.').max(2500),
});

export const folderCreateSchema = z.object({
  name: z.string().trim().min(1, 'Folder name is required.').max(80),
  description: z.string().trim().max(300).default(''),
  gradient: z.string().trim().max(80).optional(),
  isLocked: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(10000).optional(),
  coverPhotoUrl: safeHttpUrlNullable,
  coverPhotoStorageKey: z.string().trim().max(300).nullable().optional(),
});

export const folderUpdateSchema = folderCreateSchema.partial();

export const photoCreateSchema = z.object({
  folderId: z.string().min(1, 'Please choose a folder.'),
  imageUrl: z.string().url('Valid image URL is required.').max(1000),
  storageKey: z.string().trim().max(300).nullable().optional(),
  caption: z.string().trim().max(300).default(''),
});

export const photoUpdateSchema = z.object({
  folderId: z.string().min(1).optional(),
  caption: z.string().trim().max(300).optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
});

export const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1).max(500),
});

export const visitorUpdateSchema = z.object({
  isBlocked: z.boolean().optional(),
  isApprovedForLocked: z.boolean().optional(),
});
