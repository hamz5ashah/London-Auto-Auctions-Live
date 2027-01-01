import { SEED_VEHICLES, SEED_GUIDES } from './seedUkInventory';
import { publicSettings, londonNow } from '../../functions/src/market';
const now = Date.now(),
  day = (n: number) => londonNow(new Date(now + 86400000 * n)).slice(0, 10);
const lots = SEED_VEHICLES.map((v, i) => ({
  ...v,
  createdAtMs: now - i,
  updatedAtMs: now - i,
  location: ['Enfield', 'Heathrow', 'Dartford'][i % 3],
  auctionAt: v.status === 'Sold' ? '' : day(3 + i * 2) + 'T10:30',
  soldOn: v.status === 'Sold' ? day(-2 - i) : '',
  viewingSlots: [day(1) + 'T11:00', day(1) + 'T13:30'],
  description:
    'This is an example vehicle from the sample catalogue. Viewings and purchases are disabled.',
  hpiNote: 'Check the vehicle history independently before bidding.',
}));
export const preview = (path: string) =>
  path === 'site'
    ? {
        settings: publicSettings(),
        adSlots: [],
        sponsors: [],
        guides: SEED_GUIDES.map((g, i) => ({ ...g, createdAtMs: now - i, updatedAtMs: now - i })),
      }
    : path === 'stock'
      ? lots
      : (lots.find((v) => v.id === path.split('/')[1]) ?? null);
