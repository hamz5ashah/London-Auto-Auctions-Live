// London wall-clock values have the same ordering as datetime-local form fields.
export function londonNow(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/London',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return parts.year + '-' + parts.month + '-' + parts.day + 'T' + parts.hour + ':' + parts.minute;
}
export function validTime(s: string) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s)) return false;
  const t = Date.parse(s + ':00Z');
  // Skip missing and ambiguous clock-change times.
  return (
    Number.isFinite(t) &&
    new Date(t).toISOString().slice(0, 16) === s &&
    [t, t - 3600000].filter((ms) => londonNow(new Date(ms)) === s).length === 1
  );
}
export function offerOpen(
  v: {
    published?: boolean;
    isSample?: boolean;
    status?: string;
    auctionAt?: string;
    pricingBasis?: string;
  },
  now = londonNow(),
) {
  return (
    v.published === true &&
    !v.isSample &&
    (v.status === 'Available' || v.status === 'Upcoming') &&
    v.pricingBasis !== 'Hammer Sold' &&
    (!v.auctionAt || (validTime(v.auctionAt) && v.auctionAt > now))
  );
}
export function cleanValue(v: unknown) {
  return typeof v === 'string' && !v.trim().startsWith('[') ? v.trim() : '';
}
export const defaults = {
  brandIcon: '',
  heroImage: '',
  companyName: 'London Auto Auctions',
  tagline: 'Browse upcoming lots and arrange a viewing with the auction team.',
  phone: '',
  email: '',
  addressEnfield: '',
  addressHeathrow: '',
  addressDartford: '',
  openingHours: '',
  companyNumber: '',
  registeredOffice: '',
  biddingInfo: '',
  retention: '',
  privacyText: '',
  termsText: '',
  defaultBuyersPremiumNote: 'Final charges are confirmed by the auction team before purchase.',
  adsenseClientId: '',
  gaMeasurementId: '',
};
export function publicSettings(raw: Record<string, unknown> = {}) {
  return {
    ...(Object.fromEntries(
      Object.entries(defaults).map(([k, v]) => [k, cleanValue(raw[k]) || v]),
    ) as typeof defaults),
    updatedAtMs: 0,
  };
}
export function lotTitle(v: { year: number; make: string; model: string }) {
  return [v.year, v.make, v.model].join(' ');
}
export function escapeHtml(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
