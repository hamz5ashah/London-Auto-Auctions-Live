import crypto from 'node:crypto';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import nodemailer from 'nodemailer';
import { isRateLimitExceeded, validateEnquiryPayload } from './enquiryValidation';

const FIRESTORE_DATABASE_ID =
  process.env.FIRESTORE_DATABASE_ID ||
  'ai-studio-londonautoauctio-144ac8ec-3c4f-4a22-b294-676e03f801cc';

const SMTP_HOST = defineSecret('SMTP_HOST');
const SMTP_PORT = defineSecret('SMTP_PORT');
const SMTP_USER = defineSecret('SMTP_USER');
const SMTP_PASS = defineSecret('SMTP_PASS');
const SMTP_FROM = defineSecret('SMTP_FROM');
const ENQUIRY_NOTIFY_TO = defineSecret('ENQUIRY_NOTIFY_TO');

const adminApp = getApps().length ? getApp() : initializeApp();
const db = getFirestore(adminApp, FIRESTORE_DATABASE_ID);

const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;

function hashRateKey(ip: string, email: string): string {
  return crypto
    .createHash('sha256')
    .update(`${ip}|${email.toLowerCase()}`)
    .digest('hex')
    .slice(0, 32);
}

async function sendEnquiryNotificationEmail(enquiry: {
  id: string;
  vehicleTitle: string;
  vrm: string;
  fullName: string;
  email: string;
  phone: string;
  message: string;
}): Promise<void> {
  const host = SMTP_HOST.value();
  const user = SMTP_USER.value();
  const pass = SMTP_PASS.value();
  const to = ENQUIRY_NOTIFY_TO.value();
  const from = SMTP_FROM.value() || user;
  const port = Number(SMTP_PORT.value() || '587');

  if (!host || !user || !pass || !to) {
    console.warn('Enquiry email alert skipped: SMTP secrets are not configured.');
    return;
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from,
    to,
    replyTo: enquiry.email,
    subject: `New Vehicle Enquiry: ${enquiry.vrm} — ${enquiry.vehicleTitle}`,
    text: [
      `New enquiry received (Ref: ${enquiry.id})`,
      '',
      `Vehicle: ${enquiry.vehicleTitle}`,
      `Registration (VRM): ${enquiry.vrm}`,
      `Name: ${enquiry.fullName}`,
      `Email: ${enquiry.email}`,
      `Telephone: ${enquiry.phone || 'Not provided'}`,
      '',
      'Message:',
      enquiry.message,
    ].join('\n'),
  });
}

export const submitEnquiry = onCall(
  {
    region: 'europe-west2',
    enforceAppCheck: true,
    consumeAppCheckToken: true,
    secrets: [
      SMTP_HOST,
      SMTP_PORT,
      SMTP_USER,
      SMTP_PASS,
      SMTP_FROM,
      ENQUIRY_NOTIFY_TO,
    ],
  },
  async (request) => {
    const validation = validateEnquiryPayload(request.data);
    if (!validation.ok) {
      throw new HttpsError('invalid-argument', validation.error);
    }

    const payload = validation.data;

    // Verify referenced vehicle exists and is published (unless general contact enquiry)
    if (payload.vehicleId !== 'general') {
      const vehicleSnap = await db.collection('vehicles').doc(payload.vehicleId).get();
      if (!vehicleSnap.exists || vehicleSnap.data()?.published !== true) {
        throw new HttpsError('not-found', 'The selected vehicle listing is no longer available.');
      }
    }

    // Transactional sliding-window rate limiting (hashed key — never stores raw IP)
    const rawIp =
      request.rawRequest?.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() ||
      request.rawRequest?.ip ||
      'unknown';
    const rateKey = hashRateKey(rawIp, payload.email);
    const rateRef = db.collection('enquiry_rate_limits').doc(rateKey);
    const nowMs = Date.now();

    await db.runTransaction(async (tx) => {
      const snap = await tx.get(rateRef);
      const existingTimestamps = Array.isArray(snap.data()?.timestamps)
        ? (snap.data()?.timestamps as number[])
        : [];
      const check = isRateLimitExceeded(
        existingTimestamps,
        nowMs,
        RATE_WINDOW_MS,
        RATE_MAX_REQUESTS
      );
      if (check.limited) {
        throw new HttpsError(
          'resource-exhausted',
          'Too many enquiries sent recently. Please wait 15 minutes before trying again.'
        );
      }
      tx.set(
        rateRef,
        {
          timestamps: [...check.recentTimestamps, nowMs],
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    });

    const docRef = await db.collection('enquiries').add({
      vehicleId: payload.vehicleId,
      vehicleTitle: payload.vehicleTitle,
      vrm: payload.vrm,
      fullName: payload.fullName,
      email: payload.email,
      phone: payload.phone,
      message: payload.message,
      status: 'New',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    try {
      await sendEnquiryNotificationEmail({ id: docRef.id, ...payload });
    } catch {
      console.error('Enquiry saved, but notification email delivery failed.');
    }

    return { enquiryId: docRef.id };
  }
);
