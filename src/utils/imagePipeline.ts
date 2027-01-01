export interface ImageDimensions {
  width: number;
  height: number;
  wasResized: boolean;
}

export interface ProcessedImageVariant {
  blob: Blob;
  width: number;
  height: number;
  mimeType: 'image/webp' | 'image/jpeg' | 'image/png';
  extension: 'webp' | 'jpg' | 'png';
  reencoded: boolean;
}

export interface ProcessedUploadPair {
  full: ProcessedImageVariant;
  thumb: ProcessedImageVariant;
}

export const PHOTO_MAX_WIDTH = 1600;
export const PHOTO_THUMB_WIDTH = 480;
export const PHOTO_WEBP_QUALITY = 0.84;
export const PHOTO_THUMB_QUALITY = 0.78;

export const AUCTION_SHEET_MAX_WIDTH = 2400;
export const AUCTION_SHEET_THUMB_WIDTH = 600;
export const AUCTION_SHEET_WEBP_QUALITY = 0.94;
export const AUCTION_SHEET_THUMB_QUALITY = 0.84;

export const BANNER_MAX_WIDTH = 1600;
export const BANNER_WEBP_QUALITY = 0.88;

/**
 * Pure dimension calculator — never upscales images smaller than maxWidth.
 */
export function computeTargetDimensions(
  sourceWidth: number,
  sourceHeight: number,
  maxWidth: number
): ImageDimensions {
  if (
    !Number.isFinite(sourceWidth) ||
    !Number.isFinite(sourceHeight) ||
    sourceWidth <= 0 ||
    sourceHeight <= 0 ||
    maxWidth <= 0
  ) {
    throw new Error('Invalid image dimensions supplied to image pipeline.');
  }

  if (sourceWidth <= maxWidth) {
    return {
      width: Math.round(sourceWidth),
      height: Math.round(sourceHeight),
      wasResized: false,
    };
  }

  const ratio = maxWidth / sourceWidth;
  return {
    width: Math.round(maxWidth),
    height: Math.max(1, Math.round(sourceHeight * ratio)),
    wasResized: true,
  };
}

/**
 * Always re-encode auction sheets (and all uploads) via Canvas so EXIF, GPS
 * coordinates, and camera metadata are guaranteed to be stripped.
 */
export function shouldAlwaysReencodeUpload(): true {
  return true;
}

/**
 * Validates allowed image files prior to client-side Canvas processing.
 */
export function validateImageFile(
  file: { type: string; size: number },
  maxBytes = 15 * 1024 * 1024
): { valid: boolean; error?: string } {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    return {
      valid: false,
      error: 'Unsupported file format. Please upload a JPG, PNG, or WebP image.',
    };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'Selected image file is empty.' };
  }
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `Image exceeds the ${(maxBytes / (1024 * 1024)).toFixed(0)} MB upload limit.`,
    };
  }
  return { valid: true };
}

async function loadImageElement(file: File): Promise<HTMLImageElement> {
  const objectUrl = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode the selected image file.'));
    };
    img.src = objectUrl;
  });
}

async function renderCanvasToWebP(
  img: HTMLImageElement,
  target: ImageDimensions,
  quality: number
): Promise<ProcessedImageVariant> {
  const canvas = document.createElement('canvas');
  canvas.width = target.width;
  canvas.height = target.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas context unavailable for image optimisation.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, target.width, target.height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error('Failed to encode WebP image.'));
        }
      },
      'image/webp',
      quality
    );
  });

  const mimeType =
    blob.type === 'image/webp' || blob.type === 'image/jpeg' || blob.type === 'image/png'
      ? blob.type
      : 'image/webp';
  const extension = mimeType === 'image/jpeg' ? 'jpg' : mimeType === 'image/png' ? 'png' : 'webp';

  return {
    blob,
    width: target.width,
    height: target.height,
    mimeType,
    extension,
    reencoded: true,
  };
}

/**
 * Standard vehicle photo pipeline:
 * - Full image: Canvas re-encoded WebP maxWidth 1600px (strips EXIF/GPS)
 * - Listing thumbnail: Canvas re-encoded WebP maxWidth 480px
 */
export async function processVehiclePhoto(file: File): Promise<ProcessedUploadPair> {
  const check = validateImageFile(file);
  if (!check.valid) throw new Error(check.error);

  const img = await loadImageElement(file);
  const fullTarget = computeTargetDimensions(img.naturalWidth, img.naturalHeight, PHOTO_MAX_WIDTH);
  const thumbTarget = computeTargetDimensions(img.naturalWidth, img.naturalHeight, PHOTO_THUMB_WIDTH);

  const [full, thumb] = await Promise.all([
    renderCanvasToWebP(img, fullTarget, PHOTO_WEBP_QUALITY),
    renderCanvasToWebP(img, thumbTarget, PHOTO_THUMB_QUALITY),
  ]);

  return { full, thumb };
}

/**
 * Auction sheet pipeline:
 * - ALWAYS re-encodes through Canvas (high-quality 0.94 WebP, maxWidth 2400px,
 *   never upscaling) so GPS coordinates and camera EXIF metadata are stripped
 *   on every single upload regardless of file size.
 * - Generates a crisp 600px WebP thumbnail for preview cards.
 */
export async function processAuctionSheet(file: File): Promise<ProcessedUploadPair> {
  const check = validateImageFile(file, 20 * 1024 * 1024);
  if (!check.valid) throw new Error(check.error);

  const img = await loadImageElement(file);
  const fullTarget = computeTargetDimensions(
    img.naturalWidth,
    img.naturalHeight,
    AUCTION_SHEET_MAX_WIDTH
  );
  const thumbTarget = computeTargetDimensions(
    img.naturalWidth,
    img.naturalHeight,
    AUCTION_SHEET_THUMB_WIDTH
  );

  const [full, thumb] = await Promise.all([
    renderCanvasToWebP(img, fullTarget, AUCTION_SHEET_WEBP_QUALITY),
    renderCanvasToWebP(img, thumbTarget, AUCTION_SHEET_THUMB_QUALITY),
  ]);

  return { full, thumb };
}

/**
 * Single Canvas re-encoded WebP image for buyer guide covers and sponsor banners.
 */
export async function processBannerOrCoverImage(file: File): Promise<ProcessedImageVariant> {
  const check = validateImageFile(file);
  if (!check.valid) throw new Error(check.error);

  const img = await loadImageElement(file);
  const target = computeTargetDimensions(img.naturalWidth, img.naturalHeight, BANNER_MAX_WIDTH);
  return renderCanvasToWebP(img, target, BANNER_WEBP_QUALITY);
}
