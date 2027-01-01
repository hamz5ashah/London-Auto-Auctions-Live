import test from 'node:test';
import assert from 'node:assert/strict';
import { isRateLimitExceeded, validateEnquiryPayload } from './enquiryValidation';

test('validateEnquiryPayload accepts valid UK buyer enquiry and rejects malformed or honeypot input', () => {
  const ok = validateEnquiryPayload({
    vehicleId: 'veh-123',
    vehicleTitle: '2022 BMW 330e M Sport',
    vrm: 'bv72 zwr',
    fullName: 'Oliver Bennett',
    email: 'oliver@example.co.uk',
    phone: '07700 900123',
    message: 'Could I book a viewing this Thursday afternoon?',
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.data.vrm, 'BV72 ZWR');
  }

  const badEmail = validateEnquiryPayload({
    vehicleId: 'veh-123',
    vehicleTitle: '2022 BMW 330e',
    vrm: 'BV72 ZWR',
    fullName: 'Oliver',
    email: 'not-an-email',
    phone: '',
    message: 'Valid message here.',
  });
  assert.equal(badEmail.ok, false);

  const botTrap = validateEnquiryPayload({
    vehicleId: 'general',
    vehicleTitle: 'General Enquiry',
    vrm: 'GENERAL',
    fullName: 'Bot',
    email: 'bot@example.com',
    phone: '',
    message: 'Buy links now',
    website: 'https://spam.example',
  });
  assert.equal(botTrap.ok, false);
});

test('isRateLimitExceeded blocks after maxRequests inside window and resets afterwards', () => {
  const now = 1_000_000;
  const windowMs = 15 * 60 * 1000;
  const under = isRateLimitExceeded([now - 1000, now - 2000], now, windowMs, 5);
  assert.equal(under.limited, false);

  const over = isRateLimitExceeded(
    [now - 1000, now - 2000, now - 3000, now - 4000, now - 5000],
    now,
    windowMs,
    5
  );
  assert.equal(over.limited, true);

  const expired = isRateLimitExceeded(
    [now - windowMs - 1000, now - windowMs - 2000],
    now,
    windowMs,
    2
  );
  assert.equal(expired.limited, false);
  assert.equal(expired.recentTimestamps.length, 0);
});
