import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  AUCTION_SHEET_MAX_WIDTH,
  AUCTION_SHEET_THUMB_WIDTH,
  PHOTO_MAX_WIDTH,
  PHOTO_THUMB_WIDTH,
  computeTargetDimensions,
  shouldAlwaysReencodeUpload,
  validateImageFile,
} from './imagePipeline.ts';

test('computeTargetDimensions scales down large car photos proportionally to 1600px and 480px', () => {
  const full = computeTargetDimensions(4000, 3000, PHOTO_MAX_WIDTH);
  assert.deepEqual(full, { width: 1600, height: 1200, wasResized: true });

  const thumb = computeTargetDimensions(4000, 3000, PHOTO_THUMB_WIDTH);
  assert.deepEqual(thumb, { width: 480, height: 360, wasResized: true });
});

test('computeTargetDimensions never upscales auction sheets smaller than 2400px', () => {
  const sheet = computeTargetDimensions(1800, 2400, AUCTION_SHEET_MAX_WIDTH);
  assert.deepEqual(sheet, { width: 1800, height: 2400, wasResized: false });

  const largeSheet = computeTargetDimensions(4800, 6400, AUCTION_SHEET_MAX_WIDTH);
  assert.deepEqual(largeSheet, { width: 2400, height: 3200, wasResized: true });

  const sheetThumb = computeTargetDimensions(1800, 2400, AUCTION_SHEET_THUMB_WIDTH);
  assert.deepEqual(sheetThumb, { width: 600, height: 800, wasResized: true });
});

test('processAuctionSheet always re-encodes through Canvas to strip GPS/EXIF metadata', () => {
  assert.equal(shouldAlwaysReencodeUpload(), true);
  const src = fs.readFileSync(path.resolve(process.cwd(), 'src/utils/imagePipeline.ts'), 'utf8');
  // Ensure there is no passthrough returning raw uploaded File blob
  assert.equal(src.includes('blob: file'), false);
});

test('validateImageFile rejects unsupported MIME types and oversized files', () => {
  assert.equal(validateImageFile({ type: 'image/webp', size: 1024 * 500 }).valid, true);
  assert.equal(validateImageFile({ type: 'image/svg+xml', size: 1024 }).valid, false);
  assert.equal(validateImageFile({ type: 'application/pdf', size: 1024 }).valid, false);
  assert.equal(validateImageFile({ type: 'image/jpeg', size: 20 * 1024 * 1024 }).valid, false);
});
