import admin from 'firebase-admin';
import crypto from 'node:crypto';
import { env, isFirebaseAdminConfigured } from '../config/env.js';
import { PROBLEMS } from '../data/problems.js';
import { CONTESTS } from '../data/contests.js';
import type {
  AuthUser,
  ContestRecord,
  LeaderboardEntry,
  ProblemRecord,
  SubmissionRecord,
  UserProfileRecord,
} from '../types/index.js';

let firestoreDb: admin.firestore.Firestore | null = null;
let firebaseInitialized = false;
let forceMemoryStore = false;

export const setForceMemoryStore = (enabled: boolean): void => {
  forceMemoryStore = enabled;
};

export const initFirebaseAdmin = (): admin.firestore.Firestore | null => {
  if (forceMemoryStore) return null;
  if (firebaseInitialized) return firestoreDb;
  firebaseInitialized = true;

  if (!isFirebaseAdminConfigured()) {
    return null;
  }

  try {
    if (admin.apps.length === 0) {
      if (env.firebaseServiceAccountJson) {
        const parsed = JSON.parse(env.firebaseServiceAccountJson);
        admin.initializeApp({
          credential: admin.credential.cert(parsed),
          projectId: parsed.project_id || env.firebaseProjectId || undefined,
        });
      } else if (env.firebaseProjectId && env.firebaseClientEmail && env.firebasePrivateKey) {
        admin.initializeApp({
          credential: admin.credential.cert({
            projectId: env.firebaseProjectId,
            clientEmail: env.firebaseClientEmail,
            privateKey: env.firebasePrivateKey,
          }),
          projectId: env.firebaseProjectId,
        });
      } else {
        admin.initializeApp({
          credential: admin.credential.applicationDefault(),
          projectId: env.firebaseProjectId || undefined,
        });
      }
    }
    firestoreDb = admin.firestore();
    try {
      firestoreDb.settings({ ignoreUndefinedProperties: true });
    } catch {
      // settings() can only be called once per Firestore instance
    }
    return firestoreDb;
  } catch (error) {
    console.error('[Firebase Admin] Initialization failed, falling back to memory store:', error);
    firestoreDb = null;
    return null;
  }
};

export const verifyFirebaseToken = async (
  idToken: string,
): Promise<admin.auth.DecodedIdToken | null> => {
  const db = initFirebaseAdmin();
  if (!db) return null;
  try {
    return await admin.auth().verifyIdToken(idToken);
  } catch {
    return null;
  }
};

// -------------------- In-memory fallback store --------------------
const memoryUsers = new Map<string, UserProfileRecord>();
const memorySubmissions: SubmissionRecord[] = [];

const SEED_LEADERBOARD: LeaderboardEntry[] = [
  {
    rank: 1,
    userId: 'seed-1',
    displayName: 'Elena Rostova',
    country: 'DE',
    solvedCount: 22,
    easySolved: 7,
    mediumSolved: 13,
    hardSolved: 2,
    points: 4000,
    streak: 41,
    acceptanceRate: 78.4,
    isDemoProfile: true,
  },
  {
    rank: 2,
    userId: 'seed-2',
    displayName: 'Rohan Kulkarni',
    country: 'IN',
    solvedCount: 20,
    easySolved: 7,
    mediumSolved: 11,
    hardSolved: 2,
    points: 3600,
    streak: 29,
    acceptanceRate: 74.1,
    isDemoProfile: true,
  },
  {
    rank: 3,
    userId: 'seed-3',
    displayName: 'Marcus Chen',
    country: 'SG',
    solvedCount: 18,
    easySolved: 7,
    mediumSolved: 9,
    hardSolved: 2,
    points: 3200,
    streak: 19,
    acceptanceRate: 71.8,
    isDemoProfile: true,
  },
];

const buildDefaultProfile = (user: AuthUser): UserProfileRecord => {
  const now = new Date().toISOString();
  return {
    uid: user.uid,
    email: user.email || '',
    displayName: user.displayName || user.email?.split('@')[0] || 'Coder',
    photoURL: user.photoURL ?? '',
    bio: 'Competitive programmer sharpening algorithms on CodeArena.',
    country: 'Global',
    github: '',
    points: 0,
    solvedProblemSlugs: [],
    bookmarkedProblemSlugs: [],
    streak: 0,
    longestStreak: 0,
    lastSolvedDate: null,
    easySolved: 0,
    mediumSolved: 0,
    hardSolved: 0,
    totalSubmissions: 0,
    acceptedSubmissions: 0,
    createdAt: now,
    updatedAt: now,
  };
};

/**
 * Safely normalizes any partial Firestore `/users/{uid}` document
 * (for example, one created by the Firebase Web SDK before the backend ran)
 * so arrays and numeric stats are never `undefined`.
 */
export const normalizeUserProfile = (
  user: AuthUser,
  raw: Partial<UserProfileRecord> | undefined,
): { profile: UserProfileRecord; needsRepair: boolean } => {
  const defaults = buildDefaultProfile(user);
  if (!raw) {
    return { profile: defaults, needsRepair: true };
  }

  const solvedProblemSlugs = Array.isArray(raw.solvedProblemSlugs)
    ? raw.solvedProblemSlugs
    : [];
  const bookmarkedProblemSlugs = Array.isArray(raw.bookmarkedProblemSlugs)
    ? raw.bookmarkedProblemSlugs
    : [];

  const needsRepair =
    !Array.isArray(raw.solvedProblemSlugs) ||
    !Array.isArray(raw.bookmarkedProblemSlugs) ||
    typeof raw.points !== 'number' ||
    typeof raw.streak !== 'number' ||
    typeof raw.longestStreak !== 'number' ||
    typeof raw.easySolved !== 'number' ||
    typeof raw.mediumSolved !== 'number' ||
    typeof raw.hardSolved !== 'number' ||
    typeof raw.totalSubmissions !== 'number' ||
    typeof raw.acceptedSubmissions !== 'number' ||
    typeof raw.createdAt !== 'string';

  const profile: UserProfileRecord = {
    uid: raw.uid || defaults.uid,
    email: raw.email || defaults.email,
    displayName: raw.displayName || defaults.displayName,
    photoURL: typeof raw.photoURL === 'string' ? raw.photoURL : defaults.photoURL,
    bio: typeof raw.bio === 'string' ? raw.bio : defaults.bio,
    country: typeof raw.country === 'string' ? raw.country : defaults.country,
    github: typeof raw.github === 'string' ? raw.github : defaults.github,
    points: typeof raw.points === 'number' && Number.isFinite(raw.points) ? raw.points : 0,
    solvedProblemSlugs,
    bookmarkedProblemSlugs,
    streak: typeof raw.streak === 'number' && Number.isFinite(raw.streak) ? raw.streak : 0,
    longestStreak:
      typeof raw.longestStreak === 'number' && Number.isFinite(raw.longestStreak)
        ? raw.longestStreak
        : 0,
    lastSolvedDate: typeof raw.lastSolvedDate === 'string' ? raw.lastSolvedDate : null,
    easySolved: typeof raw.easySolved === 'number' ? raw.easySolved : 0,
    mediumSolved: typeof raw.mediumSolved === 'number' ? raw.mediumSolved : 0,
    hardSolved: typeof raw.hardSolved === 'number' ? raw.hardSolved : 0,
    totalSubmissions: typeof raw.totalSubmissions === 'number' ? raw.totalSubmissions : 0,
    acceptedSubmissions: typeof raw.acceptedSubmissions === 'number' ? raw.acceptedSubmissions : 0,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : defaults.createdAt,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : defaults.updatedAt,
  };

  return { profile, needsRepair };
};

export const dataStore = {
  isFirestoreConnected(): boolean {
    return initFirebaseAdmin() !== null;
  },

  /**
   * Lists all problems using a single Firestore query (no N+1 subcollection reads).
   * Hidden test cases remain strictly server-side (loaded only inside getProblemBySlug).
   */
  async listProblems(): Promise<ProblemRecord[]> {
    const db = initFirebaseAdmin();
    if (!db) return PROBLEMS;

    try {
      const snap = await db.collection('problems').orderBy('number', 'asc').get();
      if (snap.empty) return PROBLEMS;
      const results: ProblemRecord[] = [];
      for (const doc of snap.docs) {
        const data = doc.data() as Partial<ProblemRecord>;
        const localFallback = PROBLEMS.find((p) => p.slug === doc.id);
        if (localFallback || data.title) {
          results.push({
            ...(localFallback ?? ({} as ProblemRecord)),
            ...data,
            // Never lose server-side testCases for callers expecting ProblemRecord
            testCases: localFallback?.testCases ?? [],
          } as ProblemRecord);
        }
      }
      return results.length > 0 ? results : PROBLEMS;
    } catch {
      return PROBLEMS;
    }
  },

  async getProblemBySlug(slug: string): Promise<ProblemRecord | undefined> {
    const localFallback = PROBLEMS.find((p) => p.slug === slug);
    const db = initFirebaseAdmin();
    if (db) {
      try {
        const ref = db.collection('problems').doc(slug);
        const doc = await ref.get();
        if (doc.exists) {
          const data = doc.data() as Partial<ProblemRecord>;
          const testSnap = await ref.collection('hiddenTests').get();
          const testCases = !testSnap.empty
            ? testSnap.docs.map((t) => t.data() as ProblemRecord['testCases'][number])
            : localFallback?.testCases ?? [];
          return {
            ...(localFallback ?? ({} as ProblemRecord)),
            ...data,
            testCases,
          } as ProblemRecord;
        }
      } catch {
        // Fallback to static server-side catalog
      }
    }
    return localFallback;
  },

  async listContests(): Promise<ContestRecord[]> {
    const db = initFirebaseAdmin();
    if (!db) return CONTESTS;
    try {
      const snap = await db.collection('contests').get();
      if (snap.empty) return CONTESTS;
      return snap.docs.map((d) => d.data() as ContestRecord);
    } catch {
      return CONTESTS;
    }
  },

  async getOrCreateUserProfile(user: AuthUser): Promise<UserProfileRecord> {
    const db = initFirebaseAdmin();
    if (db) {
      const ref = db.collection('users').doc(user.uid);
      const snap = await ref.get();
      if (snap.exists) {
        const { profile, needsRepair } = normalizeUserProfile(
          user,
          snap.data() as Partial<UserProfileRecord>,
        );
        if (needsRepair) {
          await ref.set(profile, { merge: true });
        }
        return profile;
      }
      const created = buildDefaultProfile(user);
      await ref.set(created, { merge: true });
      return created;
    }

    const existing = memoryUsers.get(user.uid);
    if (existing) {
      const { profile } = normalizeUserProfile(user, existing);
      memoryUsers.set(user.uid, profile);
      return profile;
    }
    const created = buildDefaultProfile(user);
    memoryUsers.set(user.uid, created);
    return created;
  },

  async saveUserProfile(profile: UserProfileRecord): Promise<UserProfileRecord> {
    const db = initFirebaseAdmin();
    const updated: UserProfileRecord = {
      ...profile,
      photoURL: profile.photoURL ?? '',
      updatedAt: new Date().toISOString(),
    };

    if (db) {
      await db.collection('users').doc(updated.uid).set(updated, { merge: true });
      const acceptanceRate =
        updated.totalSubmissions > 0
          ? Number(((updated.acceptedSubmissions / updated.totalSubmissions) * 100).toFixed(1))
          : 0;
      await db.collection('leaderboard').doc(updated.uid).set(
        {
          userId: updated.uid,
          displayName: updated.displayName,
          country: updated.country || 'Global',
          solvedCount: updated.solvedProblemSlugs.length,
          easySolved: updated.easySolved,
          mediumSolved: updated.mediumSolved,
          hardSolved: updated.hardSolved,
          points: updated.points,
          streak: updated.streak,
          acceptanceRate,
          updatedAt: updated.updatedAt,
        },
        { merge: true },
      );
      return updated;
    }

    memoryUsers.set(updated.uid, updated);
    return updated;
  },

  async recordSubmission(submission: Omit<SubmissionRecord, 'id'>): Promise<SubmissionRecord> {
    const id = `sub_${crypto.randomBytes(6).toString('hex')}`;
    const record: SubmissionRecord = {
      id,
      ...submission,
      executionTimeMs: submission.executionTimeMs ?? null,
      memoryKb: submission.memoryKb ?? null,
    };

    const db = initFirebaseAdmin();
    if (db) {
      await db.collection('submissions').doc(id).set(record);
      return record;
    }

    memorySubmissions.unshift(record);
    if (memorySubmissions.length > 500) {
      memorySubmissions.length = 500;
    }
    return record;
  },

  async listUserSubmissions(userId: string, limitCount = 50): Promise<SubmissionRecord[]> {
    const db = initFirebaseAdmin();
    if (db) {
      try {
        const snap = await db
          .collection('submissions')
          .where('userId', '==', userId)
          .orderBy('createdAt', 'desc')
          .limit(limitCount)
          .get();
        return snap.docs.map((d) => d.data() as SubmissionRecord);
      } catch (err) {
        // Fallback query without orderBy (e.g. while composite index finishes building)
        console.warn('[Firestore] Indexed submissions query failed, sorting in memory:', err);
        const snap = await db
          .collection('submissions')
          .where('userId', '==', userId)
          .get();
        return snap.docs
          .map((d) => d.data() as SubmissionRecord)
          .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
          .slice(0, limitCount);
      }
    }

    return memorySubmissions.filter((s) => s.userId === userId).slice(0, limitCount);
  },

  async getLeaderboard(limitCount = 50): Promise<{
    entries: LeaderboardEntry[];
    isSampleData: boolean;
  }> {
    const db = initFirebaseAdmin();
    if (db) {
      try {
        const snap = await db
          .collection('leaderboard')
          .orderBy('points', 'desc')
          .limit(limitCount)
          .get();
        if (!snap.empty) {
          const entries = snap.docs.map((doc, idx) => {
            const d = doc.data() as Omit<LeaderboardEntry, 'rank'>;
            return { ...d, rank: idx + 1 };
          });
          return { entries, isSampleData: false };
        }
        return { entries: [], isSampleData: false };
      } catch (err) {
        console.warn('[Firestore] Leaderboard query failed:', err);
        return { entries: [], isSampleData: false };
      }
    }

    const dynamicEntries: LeaderboardEntry[] = Array.from(memoryUsers.values()).map((u) => ({
      rank: 0,
      userId: u.uid,
      displayName: u.displayName,
      country: u.country || 'Global',
      solvedCount: u.solvedProblemSlugs.length,
      easySolved: u.easySolved,
      mediumSolved: u.mediumSolved,
      hardSolved: u.hardSolved,
      points: u.points,
      streak: u.streak,
      acceptanceRate:
        u.totalSubmissions > 0
          ? Number(((u.acceptedSubmissions / u.totalSubmissions) * 100).toFixed(1))
          : 0,
      isDemoProfile: false,
    }));

    const combined = [...SEED_LEADERBOARD, ...dynamicEntries]
      .sort((a, b) => b.points - a.points || b.solvedCount - a.solvedCount || b.streak - a.streak)
      .slice(0, limitCount)
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

    return { entries: combined, isSampleData: true };
  },
};
