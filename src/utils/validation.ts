export const VEHICLE_LIMITS = {
  vrm: { min: 2, max: 12, pattern: /^[A-Z0-9 ]+$/ },
  make: { min: 1, max: 60 },
  model: { min: 1, max: 80 },
  trim: { min: 1, max: 100 },
  year: { min: 1980, max: 2030 },
  mileage: { min: 0, max: 500000 },
  colour: { min: 1, max: 60 },
  transmission: { min: 1, max: 60 },
  engineSize: { min: 1, max: 40 },
  hpiNote: { min: 0, max: 500 },
  motExpiry: { min: 2, max: 32 },
  keysCount: { min: 0, max: 6 },
  lotNumber: { min: 1, max: 24 },
  location: { min: 2, max: 100 },
  serviceHistory: { min: 0, max: 200 },
  description: { min: 0, max: 2000 },
  priceGbp: { min: 100, max: 5000000 },
  buyersPremiumRate: { min: 0, max: 25 },
  onlineFeeGbp: { min: 0, max: 2000 },
  maxImages: 20,
} as const;

export const GUIDE_LIMITS = {
  slug: { min: 2, max: 100, pattern: /^[a-z0-9-]+$/ },
  title: { min: 3, max: 140 },
  summary: { min: 10, max: 320 },
  category: { min: 2, max: 60 },
  bodyMarkdown: { min: 20, max: 20000 },
  readMinutes: { min: 1, max: 60 },
} as const;

export const SPONSOR_LIMITS = {
  name: { min: 2, max: 80 },
  headline: { min: 4, max: 160 },
  subtext: { min: 4, max: 220 },
  ctaLabel: { min: 2, max: 40 },
  targetUrl: { min: 4, max: 400 },
  adsenseSlotId: { min: 0, max: 64 },
  reservedHeightPx: { min: 60, max: 320 },
} as const;

export const ENQUIRY_LIMITS = {
  fullName: { min: 2, max: 80 },
  email: { min: 5, max: 160 },
  phone: { min: 0, max: 32 },
  message: { min: 5, max: 1200 },
} as const;

export const SETTINGS_LIMITS = {
  companyName: { min: 2, max: 100 },
  tagline: { min: 4, max: 200 },
  phone: { min: 0, max: 40 },
  email: { min: 0, max: 120 },
  address: { min: 0, max: 160 },
  openingHours: { min: 0, max: 120 },
  companyNumber: { min: 0, max: 48 },
  registeredOffice: { min: 0, max: 240 },
  biddingInfo: { min: 0, max: 1500 },
  termsText: { min: 0, max: 18000 },
  privacyText: { min: 0, max: 18000 },
  retention: { min: 0, max: 200 },
  brandIcon: { min: 0, max: 2048 },
  heroImage: { min: 0, max: 2048 },
  defaultBuyersPremiumNote: { min: 4, max: 240 },
  adsenseClientId: { min: 0, max: 64 },
  gaMeasurementId: { min: 0, max: 64 },
} as const;

/**
 * Converts Firebase / network / validation errors into clean British English
 * without ever exposing raw error JSON, user IDs, or email addresses.
 */
export function getFriendlyErrorMessage(error: unknown, fallback = 'Something went wrong. Please check your details and try again.'): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const lower = raw.toLowerCase();

  if (!raw.trim()) return fallback;
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return 'You do not have permission to complete this action. Please sign in with an authorised administrator account.';
  }
  if (lower.includes('resource-exhausted') || lower.includes('rate limit') || lower.includes('too-many-requests')) {
    return 'Too many requests have been sent recently. Please wait a few minutes before trying again.';
  }
  if (lower.includes('failed-precondition') || lower.includes('requires an index')) {
    return 'This filter combination is currently being prepared. Please try another filter or refresh shortly.';
  }
  if (lower.includes('unauthenticated')) {
    return 'Your session has expired. Please sign in again.';
  }
  if (lower.includes('unavailable') || lower.includes('network-request-failed') || lower.includes('client is offline')) {
    return 'Unable to reach the server right now. Please check your internet connection and try again.';
  }
  if (lower.includes('storage/unauthorized')) {
    return 'Image upload was not authorised. Ensure your administrator account is active and Storage rules are deployed.';
  }
  if (lower.includes('storage/canceled')) {
    return 'Upload was cancelled.';
  }
  if (lower.includes('auth/operation-not-allowed')) {
    return 'Email and password sign-in is not yet enabled in Firebase Authentication.';
  }
  if (
    lower.includes('auth/invalid-credential') ||
    lower.includes('auth/wrong-password') ||
    lower.includes('auth/user-not-found')
  ) {
    return 'Invalid email address or password. Please check your credentials and try again.';
  }
  // Never pass through raw JSON payloads or internal Firebase error codes
  if (raw.startsWith('{') || raw.includes('authInfo') || raw.includes('FirebaseError:')) {
    return fallback;
  }
  return raw;
}
