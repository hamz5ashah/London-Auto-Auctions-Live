import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateVehicleFeeEstimate, formatGBP, formatMileage } from './auctionLogic';

test('formatGBP formats British pounds cleanly with commas and no decimals', () => {
  assert.equal(formatGBP(44250), '£44,250');
  assert.equal(formatGBP(950), '£950');
  assert.equal(formatGBP(0), '£0');
});

test('formatMileage formats UK mileage with commas', () => {
  assert.equal(formatMileage(18420), '18,420 miles');
  assert.equal(formatMileage(0), '0 miles');
});

test('calculateVehicleFeeEstimate computes minimum £350 buyer premium, online fee, 20% VAT on fees, and total', () => {
  // £20,000 at 5% = £1,000 + £95 online fee = £1,095 -> 20% VAT = £219 -> Total £21,314
  const mid = calculateVehicleFeeEstimate(20000, 5.0, 95);
  assert.equal(mid.buyersPremium, 1000);
  assert.equal(mid.onlineFee, 95);
  assert.equal(mid.vatOnFees, 219);
  assert.equal(mid.totalPayable, 21314);

  // £4,000 at 5% = £200 -> min £350 + £95 = £445 -> 20% VAT = £89 -> Total £4,534
  const low = calculateVehicleFeeEstimate(4000, 5.0, 95);
  assert.equal(low.buyersPremium, 350);
  assert.equal(low.vatOnFees, 89);
  assert.equal(low.totalPayable, 4534);
});
