import { ID } from 'appwrite';
import { storage } from './client';
import { APPWRITE_CONFIG, isAppwriteConfigured } from './config';

const IMAGE_RULE = {
  maxBytes: 8 * 1024 * 1024,
  mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  extensions: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
  optimizeImage: true,
  maxDimension: 1800,
};

const CERT_RULE = {
  maxBytes: 5 * 1024 * 1024,
  mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf'],
  extensions: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'pdf'],
  optimizeImage: true,
  maxDimension: 1600,
};

const RESUME_RULE = {
  maxBytes: 10 * 1024 * 1024,
  mimeTypes: ['application/pdf'],
  extensions: ['pdf'],
  optimizeImage: false,
};

function resolveUploadRule(bucketId, { isPdf = false, allowPdf = false } = {}) {
  if (isPdf) return RESUME_RULE;
  if (allowPdf) return CERT_RULE;

  if (bucketId === 'resume_files') return RESUME_RULE;
  if (bucketId === 'certification_images') return CERT_RULE;

  const knownBuckets = new Set(Object.values(APPWRITE_CONFIG.buckets));
  if (!knownBuckets.has(bucketId)) {
    return null;
  }
  return IMAGE_RULE;
}

export function validateUploadFile(file, bucketId, options = {}) {
  if (!file) {
    throw new Error('Please choose a file to upload.');
  }

  const rule = resolveUploadRule(bucketId, options);
  if (!rule) {
    throw new Error('Unsupported storage bucket.');
  }

  const ext = file.name?.split('.').pop()?.toLowerCase() || '';
  if (!rule.extensions.includes(ext)) {
    throw new Error(`Invalid file extension (.${ext}). Allowed: ${rule.extensions.join(', ')}.`);
  }

  if (file.type && !rule.mimeTypes.includes(file.type)) {
    throw new Error(`Invalid file type (${file.type}).`);
  }

  if (file.size > rule.maxBytes) {
    const mb = (rule.maxBytes / (1024 * 1024)).toFixed(0);
    throw new Error(`File exceeds the ${mb} MB size limit.`);
  }
}

/**
 * Optimizes large raster images to WebP via offscreen canvas before uploading to Appwrite.
 */
async function optimizeImageFile(file, maxDimension = 1600) {
  if (typeof window === 'undefined' || !file.type?.startsWith('image/')) {
    return file;
  }
  if (file.type === 'image/avif' || file.size < 180 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^/.]+$/, '');
          resolve(new File([blob], `${baseName}.webp`, { type: 'image/webp' }));
        },
        'image/webp',
        0.86,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export const storageService = {
  validateUploadFile,

  async uploadFile(bucketId, file, options = {}) {
    if (!isAppwriteConfigured()) {
      throw new Error('Configure Appwrite environment variables before uploading files.');
    }

    validateUploadFile(file, bucketId, options);
    const rule = resolveUploadRule(bucketId, options);
    const processedFile = rule?.optimizeImage
      ? await optimizeImageFile(file, rule.maxDimension)
      : file;

    const uploaded = await storage.createFile({
      bucketId,
      fileId: ID.unique(),
      file: processedFile,
    });

    return {
      fileId: uploaded.$id,
      name: uploaded.name,
      mimeType: uploaded.mimeType,
      sizeOriginal: uploaded.sizeOriginal,
      viewUrl: this.getFileViewUrl(bucketId, uploaded.$id),
    };
  },

  async replaceFile(bucketId, newFile, previousFileId, options = {}) {
    const result = await this.uploadFile(bucketId, newFile, options);
    if (previousFileId && previousFileId !== result.fileId) {
      try {
        await storage.deleteFile({ bucketId, fileId: previousFileId });
      } catch {
        // Non-fatal if previous file was already removed
      }
    }
    return result;
  },

  async deleteFile(bucketId, fileId) {
    if (!isAppwriteConfigured() || !fileId) return;
    await storage.deleteFile({ bucketId, fileId });
  },

  getFileViewUrl(bucketId, fileId) {
    if (!isAppwriteConfigured() || !bucketId || !fileId) return '';
    return String(storage.getFileView({ bucketId, fileId }));
  },

  /**
   * Returns a public Appwrite Storage `/view` URL.
   * Uploaded images are already resized and converted to WebP client-side in `uploadFile`,
   * avoiding Appwrite's `/preview` image-transformation endpoint (blocked with HTTP 403 on Free plans).
   */
  getOptimizedImageUrl(bucketId, fileId) {
    return this.getFileViewUrl(bucketId, fileId);
  },

  getFileDownloadUrl(bucketId, fileId) {
    if (!isAppwriteConfigured() || !bucketId || !fileId) return '';
    return String(storage.getFileDownload({ bucketId, fileId }));
  },
};
