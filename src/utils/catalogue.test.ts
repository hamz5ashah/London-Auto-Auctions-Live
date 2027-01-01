import test from 'node:test';
import assert from 'node:assert/strict';
import { selectStock, fee, gearbox, offerOpen } from './catalogue';
import { preview } from '../data/preview';
import type { Vehicle } from '../types/cms';
import { validTime, londonNow, publicSettings, escapeHtml } from '../../functions/src/market';
const all = preview('stock') as Vehicle[],
  v = all[0],
  actual = { ...v, isSample: false };
test('Search matches space-free plates and lot numbers after row twelve, never drafts', () => {
  const rows = [...Array(13).fill(all[1]), { ...v, published: false }, v];
  for (const q of ['LB23XTR', 'lb23 xtr', 'lot104', 'Land Defender'])
    assert.deepEqual(selectStock(rows, new URLSearchParams({ q })), [v]);
});
test('Filters combine with sort, year, cost, mileage and mechanical criteria', () => {
  const p = new URLSearchParams({
    year: '2022',
    min: '50000',
    max: '53000',
    miles: '18500',
    make: v.make,
    model: v.model,
    fuelType: v.fuelType,
    gearbox: gearbox(v),
    hpiStatus: v.hpiStatus,
    ulezStatus: v.ulezStatus,
    location: v.location,
  });
  assert.deepEqual(selectStock(all, p), [v]);
  p.set('miles', '100');
  assert.deepEqual(selectStock(all, p), []);
  const prices = selectStock(all, new URLSearchParams({ sort: 'price' })).map((r) => r.priceGbp);
  assert.deepEqual(
    prices,
    [...prices].sort((a, b) => a - b),
  );
});
test('Sold, active and no-match states remain distinct', () => {
  assert.equal(selectStock(all, new URLSearchParams(), true).length, 2);
  assert.equal(selectStock(all, new URLSearchParams()).length, 6);
  assert.equal(selectStock(all, new URLSearchParams({ status: 'Sold', hpiStatus: 'Cat S' })).length, 0);
});
test('Sample, expired, withdrawn and sold records cannot be requested', () => {
  assert.equal(offerOpen(actual), true);
  for (const x of [
    v,
    { ...actual, published: false },
    { ...actual, status: 'Sold' },
    { ...actual, status: 'Under Offer' },
    { ...actual, auctionAt: '2020-01-01T12:00' },
    { ...actual, pricingBasis: 'Hammer Sold' },
  ])
    assert.equal(offerOpen(x), false);
});
test('Fee input boundary, fractional, blank and zero states never reuse price', () => {
  for (const t of ['', '0', '-1', '99', '0.5', '101.1', '5000001', 'Infinity'])
    assert.equal(fee(v, t), null);
  assert.equal(fee(v, '100')?.totalPayable, 634);
  assert.equal(fee(v)?.totalPayable, 55344);
});
test('London time follows seasonal changes, detecting invalid dates and repeated times', () => {
  assert.equal(londonNow(new Date('2027-06-01T12:00Z')), '2027-06-01T13:00');
  assert.equal(validTime('2027-02-31T12:00'), false);
  assert.equal(validTime('2027-03-28T01:30'), false);
  assert.equal(validTime('2027-10-31T01:30'), false);
  assert.equal(validTime('2027-10-31T13:30'), true);
});
test('Legacy business placeholders are hidden while preserving supplied values', () => {
  const s = publicSettings({
    companyName: '[Company Name]',
    email: '[UK EMAIL]',
    companyNumber: 'UK42',
    addressEnfield: '[Site 1]',
  });
  assert.equal(s.companyName, 'London Auto Auctions');
  assert.equal(s.companyNumber, 'UK42');
  assert.equal(s.email, '');
  assert.equal(s.addressEnfield, '');
  assert.equal(escapeHtml('"<car>&'), '&quot;&lt;car&gt;&amp;');
});
