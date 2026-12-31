import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

const cleanEnvValue = (value: string | undefined): string => {
  if (!value) return '';
  return value.trim().replace(/^["']|["']$/g, '').trim();
};

const firebaseConfig = {
  apiKey: cleanEnvValue(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: cleanEnvValue(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: cleanEnvValue(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: cleanEnvValue(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: cleanEnvValue(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: cleanEnvValue(import.meta.env.VITE_FIREBASE_APP_ID),
};

const isPlaceholder = (value: string): boolean => {
  if (!value) return true;
  const lower = value.toLowerCase();
  return lower.includes('your_') || lower.includes('placeholder') || lower.includes('example');
};

/**
 * Returns ONLY the names of missing or placeholder required Firebase Web SDK
 * build-time environment variables (never returns secret or config values).
 */
export const getMissingFirebaseEnvVars = (): string[] => {
  const required: Array<[string, string]> = [
    ['VITE_FIREBASE_API_KEY', firebaseConfig.apiKey],
    ['VITE_FIREBASE_AUTH_DOMAIN', firebaseConfig.authDomain],
    ['VITE_FIREBASE_PROJECT_ID', firebaseConfig.projectId],
    ['VITE_FIREBASE_APP_ID', firebaseConfig.appId],
  ];
  return required.filter(([, val]) => isPlaceholder(val)).map(([name]) => name);
};

export const missingFirebaseEnvVars = getMissingFirebaseEnvVars();
export const isFirebaseConfigured = missingFirebaseEnvVars.length === 0;

export const getFirebaseConfigErrorMessage = (): string => {
  const missing = missingFirebaseEnvVars.join(', ');
  return missing
    ? `Firebase Web SDK configuration is missing or contains placeholders for: ${missing}. Verify these VITE_FIREBASE_* variables are set in your build environment (Vercel Project Settings for production, or frontend/.env locally) and trigger a fresh build.`
    : 'Firebase Auth is not initialized.';
};

export const firebaseProjectId = firebaseConfig.projectId || 'codearena-61fc8';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });

  // Explicitly persist Firebase auth state across page refreshes
  void setPersistence(auth, browserLocalPersistence).catch(() => {
    // Browser may restrict storage in private iframes
  });
}

/**
 * Converts Firebase Authentication error codes into clear user-facing messages.
 */
export const formatFirebaseAuthError = (err: unknown): string => {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact support if you think this is an error.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a few minutes before trying again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Google sign-in popup was blocked by your browser. Allow popups for this site and retry.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Console (Authentication → Settings → Authorized domains).';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase Authentication. Check your connection.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase Authentication for this project.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
};

export { app, auth, db, googleProvider };
