import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';
import { getFriendlyErrorMessage } from './utils/validation';

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const functions = getFunctions(app, 'europe-west2');
export const googleProvider = new GoogleAuthProvider();

export const FIREBASE_CONFIG_META = {
  projectId: firebaseConfig.projectId,
  databaseId: firebaseConfig.firestoreDatabaseId,
  storageBucket: firebaseConfig.storageBucket,
};

// Initialise Firebase App Check (reCAPTCHA v3) when VITE_RECAPTCHA_SITE_KEY is configured
const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY?.trim();
if (typeof window !== 'undefined' && recaptchaSiteKey) {
  const debugToken = import.meta.env.VITE_APPCHECK_DEBUG_TOKEN?.trim();
  if (import.meta.env.DEV && debugToken) {
    (window as unknown as Record<string, unknown>).FIREBASE_APPCHECK_DEBUG_TOKEN =
      debugToken === 'true' ? true : debugToken;
  }
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(recaptchaSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function extractSafeErrorCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'string' && code.length <= 64) {
      return code;
    }
  }
  return 'unknown';
}

/**
 * Handles Firestore/Functions errors without logging or exposing raw JSON,
 * user IDs, email addresses, or auth tokens to users or the browser console.
 */
export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const code = extractSafeErrorCode(error);
  console.error(`Data operation failed (${operationType}${path ? ` ${path}` : ''}): ${code}`);
  throw new Error(getFriendlyErrorMessage(error));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'site_settings', 'general'));
  } catch (error) {
    const code = extractSafeErrorCode(error);
    if (code === 'unavailable') {
      console.error('Database connection unavailable.');
    }
  }
}

void testConnection();
