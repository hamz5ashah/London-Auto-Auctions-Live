import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ENQUIRY_LIMITS,
  GUIDE_LIMITS,
  SETTINGS_LIMITS,
  SPONSOR_LIMITS,
  VEHICLE_LIMITS,
  getFriendlyErrorMessage,
} from './validation.ts';

test('validation limits match firestore.rules bounds', () => {
  assert.equal(VEHICLE_LIMITS.vrm.max, 12);
  assert.equal(VEHICLE_LIMITS.description.max, 2000);
  assert.equal(VEHICLE_LIMITS.priceGbp.min, 100);
  assert.equal(VEHICLE_LIMITS.priceGbp.max, 5000000);
  assert.equal(GUIDE_LIMITS.bodyMarkdown.min, 20);
  assert.equal(GUIDE_LIMITS.bodyMarkdown.max, 20000);
  assert.equal(SPONSOR_LIMITS.reservedHeightPx.min, 60);
  assert.equal(SPONSOR_LIMITS.reservedHeightPx.max, 320);
  assert.equal(ENQUIRY_LIMITS.message.max, 1200);
  assert.equal(SETTINGS_LIMITS.companyName.max, 100);
});

test('getFriendlyErrorMessage strips raw JSON, user IDs, and internal codes', () => {
  const jsonLeak = JSON.stringify({
    error: 'Missing or insufficient permissions.',
    authInfo: { userId: 'uid_secret_123', email: 'private@example.com' },
  });
  const friendly = getFriendlyErrorMessage(new Error(jsonLeak));
  assert.equal(friendly.includes('uid_secret_123'), false);
  assert.equal(friendly.includes('private@example.com'), false);
  assert.match(friendly, /permission/i);

  const genericJson = getFriendlyErrorMessage(new Error('{"internal":"trace"}'), 'Fallback message.');
  assert.equal(genericJson, 'Fallback message.');
});
