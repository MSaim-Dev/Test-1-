import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from './firebase';
import { sanitizeId } from './firestoreStore';

const MAX_INPUT_BYTES = 15 * 1024 * 1024; // 15 MB raw mobile camera limit
const MAX_DIMENSION = 1200; // Crisp storefront quality while staying fast on mobile data
const OUTPUT_QUALITY = 0.84;

export interface UploadImageError extends Error {
  code?: string;
  needsStorageSetup?: boolean;
}

function makeUploadError(message: string, code?: string, needsStorageSetup = false): UploadImageError {
  const err = new Error(message) as UploadImageError;
  err.code = code;
  err.needsStorageSetup = needsStorageSetup;
  return err;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(makeUploadError('Could not read this image. Please try a JPG, PNG, or WebP photo.'));
    };
    img.src = objectUrl;
  });
}

export async function compressProductImage(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw makeUploadError('Please select a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw makeUploadError('Image is larger than 15 MB. Please choose a smaller photo.');
  }

  // Keep GIFs untouched to preserve animation if uploaded
  if (file.type === 'image/gif' && file.size <= 3 * 1024 * 1024) {
    return file;
  }

  const img = await loadImageElement(file);
  const { naturalWidth, naturalHeight } = img;
  if (!naturalWidth || !naturalHeight) {
    throw makeUploadError('This image appears to be empty or corrupted.');
  }

  const scale = Math.min(1, MAX_DIMENSION / Math.max(naturalWidth, naturalHeight));
  const width = Math.max(1, Math.round(naturalWidth * scale));
  const height = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return file;
  }

  // Fill white behind transparent PNGs when exporting JPEG
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const outputType = file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        resolve(blob ?? file);
      },
      outputType,
      OUTPUT_QUALITY
    );
  });
}

export async function uploadProductImage(
  file: File,
  productKey: string,
  onProgress?: (percent: number) => void
): Promise<string> {
  onProgress?.(5);
  const optimizedBlob = await compressProductImage(file);
  const ext =
    optimizedBlob.type === 'image/webp'
      ? 'webp'
      : optimizedBlob.type === 'image/gif'
        ? 'gif'
        : 'jpg';

  const safeKey = sanitizeId(productKey || 'product') || 'product';
  const filePath = `products/${safeKey}-${Date.now()}.${ext}`;
  const storageRef = ref(storage, filePath);

  return new Promise<string>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, optimizedBlob, {
      contentType: optimizedBlob.type || 'image/jpeg',
      cacheControl: 'public,max-age=31536000',
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0) {
          const pct = Math.min(
            98,
            Math.max(10, Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100))
          );
          onProgress?.(pct);
        }
      },
      (error: { code?: string; message?: string }) => {
        const code = error.code ?? '';
        if (
          code === 'storage/unauthorized' ||
          code === 'storage/unauthenticated'
        ) {
          reject(
            makeUploadError(
              'Firebase Storage blocked this upload. Open Firebase Console → Storage → Rules and publish the rules from storage.rules.',
              code,
              true
            )
          );
          return;
        }
        if (code === 'storage/bucket-not-found' || code === 'storage/project-not-found') {
          reject(
            makeUploadError(
              'Firebase Storage is not enabled yet. Open Firebase Console → Build → Storage and click Get Started.',
              code,
              true
            )
          );
          return;
        }
        if (code === 'storage/canceled') {
          reject(makeUploadError('Upload canceled.', code));
          return;
        }
        reject(
          makeUploadError(
            'Could not upload image. Ensure Firebase Storage is enabled in your Firebase Console, or paste an image URL below.',
            code,
            true
          )
        );
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(task.snapshot.ref);
          onProgress?.(100);
          resolve(downloadUrl);
        } catch (err) {
          reject(
            makeUploadError(
              err instanceof Error ? err.message : 'Uploaded, but could not fetch image URL.'
            )
          );
        }
      }
    );
  });
}
