import type { UploadedImageMeta } from '../types/forensic';

const ACCEPTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_DIMENSION = 1920;
const MAX_INPUT_BYTES = 20 * 1024 * 1024;

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function resolveMimeType(file: File): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  const type = file.type.toLowerCase();
  if (ACCEPTED_MIME_TYPES.has(type)) {
    return type as 'image/jpeg' | 'image/png' | 'image/webp';
  }
  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';
  if (lowerName.endsWith('.png')) return 'image/png';
  if (lowerName.endsWith('.webp')) return 'image/webp';
  return null;
}

export async function processUploadedImage(file: File): Promise<UploadedImageMeta> {
  const mimeType = resolveMimeType(file);
  if (!mimeType) {
    throw new Error('Unsupported file type. Upload a JPG, PNG, or WEBP photograph.');
  }

  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('File exceeds the 20 MB limit. Choose a smaller photograph.');
  }

  const originalDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode image. Verify the file is not corrupted.'));
    el.src = originalDataUrl;
  });

  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;

  // Resize very large photos down cleanly so API uploads remain crisp yet fast
  if (naturalWidth <= MAX_DIMENSION && naturalHeight <= MAX_DIMENSION && file.size <= 4 * 1024 * 1024) {
    const base64Data = originalDataUrl.split(',')[1] ?? '';
    return {
      fileName: file.name,
      mimeType,
      dataUrl: originalDataUrl,
      base64Data,
      width: naturalWidth,
      height: naturalHeight,
      fileSizeBytes: file.size,
    };
  }

  const scale = Math.min(1, MAX_DIMENSION / Math.max(naturalWidth, naturalHeight));
  const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
  const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const base64Data = originalDataUrl.split(',')[1] ?? '';
    return {
      fileName: file.name,
      mimeType,
      dataUrl: originalDataUrl,
      base64Data,
      width: naturalWidth,
      height: naturalHeight,
      fileSizeBytes: file.size,
    };
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const outputMime: 'image/jpeg' | 'image/png' | 'image/webp' =
    mimeType === 'image/png' && file.size <= 6 * 1024 * 1024 ? 'image/png' : 'image/jpeg';
  const quality = outputMime === 'image/jpeg' ? 0.9 : undefined;
  const resizedDataUrl = canvas.toDataURL(outputMime, quality);
  const base64Data = resizedDataUrl.split(',')[1] ?? '';

  return {
    fileName: file.name,
    mimeType: outputMime,
    dataUrl: resizedDataUrl,
    base64Data,
    width: targetWidth,
    height: targetHeight,
    fileSizeBytes: Math.round((base64Data.length * 3) / 4),
  };
}
