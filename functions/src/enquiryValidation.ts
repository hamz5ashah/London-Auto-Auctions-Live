export interface EnquiryPayload {
  vehicleId: string;
  vehicleTitle: string;
  vrm: string;
  fullName: string;
  email: string;
  phone: string;
  message: string;
  website?: string; // Honeypot field — must stay empty
}

export interface ValidatedEnquiry {
  vehicleId: string;
  vehicleTitle: string;
  vrm: string;
  fullName: string;
  email: string;
  phone: string;
  message: string;
}

const ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEnquiryPayload(
  raw: unknown
): { ok: true; data: ValidatedEnquiry } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Invalid enquiry payload.' };
  }

  const input = raw as Record<string, unknown>;

  // Silent honeypot check
  if (typeof input.website === 'string' && input.website.trim().length > 0) {
    return { ok: false, error: 'Submission rejected.' };
  }

  const vehicleId = String(input.vehicleId ?? 'general').trim();
  const vehicleTitle = String(input.vehicleTitle ?? 'General Enquiry').trim();
  const vrm = String(input.vrm ?? 'GENERAL').trim().toUpperCase();
  const fullName = String(input.fullName ?? '').trim();
  const email = String(input.email ?? '').trim().toLowerCase();
  const phone = String(input.phone ?? '').trim();
  const message = String(input.message ?? '').trim();

  if (!ID_REGEX.test(vehicleId)) {
    return { ok: false, error: 'Invalid vehicle reference.' };
  }
  if (vehicleTitle.length < 2 || vehicleTitle.length > 140) {
    return { ok: false, error: 'Vehicle title must be between 2 and 140 characters.' };
  }
  if (vrm.length < 2 || vrm.length > 16) {
    return { ok: false, error: 'Vehicle registration reference is invalid.' };
  }
  if (fullName.length < 2 || fullName.length > 80) {
    return { ok: false, error: 'Please enter your full name (2 to 80 characters).' };
  }
  if (email.length < 5 || email.length > 160 || !EMAIL_REGEX.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (phone.length > 32) {
    return { ok: false, error: 'Telephone number must be 32 characters or fewer.' };
  }
  if (message.length < 5 || message.length > 1200) {
    return { ok: false, error: 'Message must be between 5 and 1,200 characters.' };
  }

  return {
    ok: true,
    data: {
      vehicleId,
      vehicleTitle,
      vrm,
      fullName,
      email,
      phone,
      message,
    },
  };
}

export function isRateLimitExceeded(
  timestampsMs: number[],
  nowMs: number,
  windowMs: number,
  maxRequests: number
): { limited: boolean; recentTimestamps: number[] } {
  const cutoff = nowMs - windowMs;
  const recentTimestamps = timestampsMs.filter((ts) => ts > cutoff);
  return {
    limited: recentTimestamps.length >= maxRequests,
    recentTimestamps,
  };
}
