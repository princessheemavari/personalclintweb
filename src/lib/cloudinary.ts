import { v2 as cloudinary } from 'cloudinary';

let configured = false;

function ensureConfigured() {
  if (configured) return true;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return false;
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  configured = true;
  return true;
}

export function isCloudinaryConfigured(): boolean {
  return ensureConfigured();
}

export async function uploadImageToCloudinary(
  buffer: Buffer,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp',
  subfolder = 'photos'
): Promise<{ url: string; storageKey: string }> {
  if (!ensureConfigured()) {
    throw new Error(
      'Image storage is not configured yet. Please add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to your .env.local file.'
    );
  }

  const rootFolder = (process.env.CLOUDINARY_FOLDER || 'ashini-personal').replace(
    /[^a-zA-Z0-9/_-]/g,
    ''
  );
  const safeSubfolder = subfolder.replace(/[^a-zA-Z0-9/_-]/g, '');

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `${rootFolder}/${safeSubfolder}`,
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        transformation: [{ quality: 'auto:good', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error || !result) {
          reject(new Error(error?.message || 'Failed to upload image to Cloudinary.'));
          return;
        }
        resolve({
          url: result.secure_url,
          storageKey: result.public_id,
        });
      }
    );

    // Send raw validated bytes directly to Cloudinary
    void mimeType;
    uploadStream.end(buffer);
  });
}

export async function deleteImageFromCloudinary(storageKey: string | null | undefined) {
  if (!storageKey) return;
  if (!ensureConfigured()) return;

  try {
    await cloudinary.uploader.destroy(storageKey, { resource_type: 'image' });
  } catch (err) {
    console.error(`Failed to delete Cloudinary asset (${storageKey}):`, err);
  }
}
