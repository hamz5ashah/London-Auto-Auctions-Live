import type { Vehicle } from '../types/cms';
import { calculateVehicleFeeEstimate } from './auctionLogic';
export { londonNow, lotTitle, offerOpen } from '../../functions/src/market';
export function dateLabel(s: string, withTime = true) {
  if (!s || Number.isNaN(Date.parse(s))) return 'Date to be announced';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(new Date(s + (s.length === 16 ? ':00Z' : '')));
}
export function fee(v: Vehicle, input = String(v.priceGbp)) {
  const num = Number(input);
  return input.trim() && Number.isInteger(num) && num >= 100 && num <= 5000000
    ? calculateVehicleFeeEstimate(num, v.buyersPremiumRate, v.onlineFeeGbp)
    : null;
}
export const compact = (s: string) => s.toLowerCase().replace(/[\s.-]+/g, '');
export const gearbox = (v: Vehicle) =>
  /auto|dsg|cvt|tronic|pdk|single.speed/i.test(v.transmission)
    ? 'Automatic'
    : /manual/i.test(v.transmission)
      ? 'Manual'
      : v.transmission;
export const fields = [
  'make',
  'model',
  'location',
  'fuelType',
  'hpiStatus',
  'ulezStatus',
  'status',
] as const;
export function selectStock(stock: Vehicle[], p: URLSearchParams, archive = false) {
  const q = (p.get('q') || '').trim().toLowerCase();
  const status = p.get('status');
  const list = stock.filter((v) => {
    if (
      !v.published ||
      (archive ? v.status !== 'Sold' : !status && !p.has('includeSold') && v.status === 'Sold')
    )
      return false;
    if (fields.some((k) => p.get(k) && p.get(k) !== v[k])) return false;
    if (p.get('gearbox') && p.get('gearbox') !== gearbox(v)) return false;
    if (
      (p.get('min') && v.priceGbp < Number(p.get('min'))) ||
      (p.get('max') && v.priceGbp > Number(p.get('max'))) ||
      (p.get('year') && v.year < Number(p.get('year'))) ||
      (p.get('miles') && v.mileage > Number(p.get('miles')))
    )
      return false;
    if (p.get('date') && !v.auctionAt?.startsWith(p.get('date')!)) return false;
    if (!q) return true;
    const s = [v.vrm, v.lotNumber, v.year, v.make, v.model, v.trim, v.location, v.fuelType]
      .join(' ')
      .toLowerCase();
    return (
      q.split(/\s+/).every((t) => s.includes(t)) ||
      [v.vrm, v.lotNumber, v.make + ' ' + v.model].some((t) => compact(t).includes(compact(q)))
    );
  });
  return list.sort((a, b) => {
    switch (p.get('sort')) {
      case 'price':
        return a.priceGbp - b.priceGbp;
      case 'high':
        return b.priceGbp - a.priceGbp;
      case 'mileage':
        return a.mileage - b.mileage;
      case 'year':
        return b.year - a.year;
      case 'date':
        return (a.auctionAt || 'z').localeCompare(b.auctionAt || 'z');
      case 'new':
        return b.createdAtMs - a.createdAtMs;
      default:
        return archive
          ? (b.soldOn || '').localeCompare(a.soldOn || '') || b.updatedAtMs - a.updatedAtMs
          : Number(b.featured) - Number(a.featured) || b.createdAtMs - a.createdAtMs;
    }
  });
}
export function calFile(id: string, when: string, title: string, place: string) {
  const safe = (t: string) => t.replace(/([\\,;])/g, '\\$1').replace(/[\r\n]+/g, ' ');
  const content = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//London Auto Auctions//Events//EN',
    'BEGIN:VEVENT',
    'UID:' + safe(id) + '@' + location.hostname,
    'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
    'DTSTART;TZID=Europe/London:' + when.replace(/[-:]/g, '') + '00',
    'SUMMARY:' + safe(title),
    'LOCATION:' + safe(place),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(content);
}

export function priceLabel(v: Vehicle) {
  if (v.status === 'Sold') return 'Sold price';
  return v.pricingBasis === 'Buy It Now'
    ? 'Buy it now'
    : v.pricingBasis === 'Guide Price'
      ? 'Guide price'
      : 'Current price';
}
