import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import {
  auth,
  db,
  formatFirebaseAuthError,
  googleProvider,
  isFirebaseConfigured,
} from '../lib/firebase';
import { api, registerApiAuthGetter } from '../lib/api';
import type { HealthResponse, UserProfile } from '../types';

export interface AuthSessionUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  isDemo: boolean;
}

interface AuthContextValue {
  user: AuthSessionUser | null;
  profile: UserProfile | null;
  loading: boolean;
  firebaseReady: boolean;
  health: HealthResponse | null;
  signIn: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  signInDemo: (displayName?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setProfile: React.Dispatch<React.SetStateAction<UserProfile | null>>;
}

const DEMO_STORAGE_KEY = 'codearena_demo_session_v1';

const AuthContext = createContext<AuthContextValue | null>(null);

const mapFirebaseUser = (fbUser: FirebaseUser): AuthSessionUser => ({
  uid: fbUser.uid,
  email: fbUser.email ?? '',
  displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Coder',
  photoURL: fbUser.photoURL ?? undefined,
  isDemo: false,
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthSessionUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState<HealthResponse | null>(null);

  const syncApiAuth = useCallback((sessionUser: AuthSessionUser | null) => {
    registerApiAuthGetter(async () => {
      if (!sessionUser) return {};
      if (isFirebaseConfigured && auth?.currentUser) {
        const idToken = await auth.currentUser.getIdToken();
        return { idToken };
      }
      if (!isFirebaseConfigured && sessionUser.isDemo) {
        return {
          demoUser: {
            uid: sessionUser.uid,
            email: sessionUser.email,
            displayName: sessionUser.displayName,
          },
        };
      }
      return {};
    });
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      return;
    }
    try {
      const { profile: fetched } = await api.getMyProfile();
      setProfile(fetched);
    } catch {
      // Backend might be restarting or temporarily unreachable
    }
  }, [user]);

  useEffect(() => {
    api
      .getHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  useEffect(() => {
    // 1. Real Firebase Auth listener — strictly NO demo fallback when Firebase is configured
    if (isFirebaseConfigured && auth) {
      localStorage.removeItem(DEMO_STORAGE_KEY);
      const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
        if (fbUser) {
          const mapped = mapFirebaseUser(fbUser);
          setUser(mapped);
          syncApiAuth(mapped);
          try {
            const { profile: fetched } = await api.getMyProfile();
            setProfile(fetched);
          } catch {
            // Keep Firebase session active; backend Admin SDK credentials may still need setup
          }
        } else {
          setUser(null);
          setProfile(null);
          syncApiAuth(null);
        }
        setLoading(false);
      });
      return () => unsubscribe();
    }

    // 2. Local setup/demo session persistence ONLY when Firebase Web SDK keys are not configured
    const stored = localStorage.getItem(DEMO_STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as AuthSessionUser;
        setUser(parsed);
        syncApiAuth(parsed);
        api
          .getMyProfile()
          .then(({ profile: fetched }) => setProfile(fetched))
          .catch(() => {});
      } catch {
        localStorage.removeItem(DEMO_STORAGE_KEY);
      }
    }
    setLoading(false);
  }, [syncApiAuth]);

  const ensureFirestoreUserDoc = async (fbUser: FirebaseUser, displayName: string) => {
    if (!db) return;
    try {
      // Only write client-permitted profile fields (scoring fields are managed by backend Admin SDK)
      await setDoc(
        doc(db, 'users', fbUser.uid),
        {
          uid: fbUser.uid,
          email: fbUser.email ?? '',
          displayName,
          photoURL: fbUser.photoURL ?? '',
          updatedAt: new Date().toISOString(),
        },
        { merge: true },
      );
    } catch {
      // Rules or offline state — backend Admin SDK also creates the user document on /api/users/me
    }
  };

  const signIn = async (email: string, password: string) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        'Firebase Auth keys are not configured in frontend/.env for project codearena-61fc8.',
      );
    }
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      localStorage.removeItem(DEMO_STORAGE_KEY);
      const mapped = mapFirebaseUser(cred.user);
      setUser(mapped);
      syncApiAuth(mapped);
      await cred.user.getIdToken(true);
      try {
        const { profile: fetched } = await api.getMyProfile();
        setProfile(fetched);
      } catch {
        // Backend Admin SDK may be unconfigured during initial setup
      }
    } catch (err) {
      throw new Error(formatFirebaseAuthError(err));
    }
  };

  const register = async (name: string, email: string, password: string) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        'Firebase Auth keys are not configured in frontend/.env for project codearena-61fc8.',
      );
    }
    try {
      const cleanName = name.trim();
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: cleanName });
      await cred.user.getIdToken(true);
      await ensureFirestoreUserDoc(cred.user, cleanName);
      localStorage.removeItem(DEMO_STORAGE_KEY);
      const mapped: AuthSessionUser = {
        ...mapFirebaseUser(cred.user),
        displayName: cleanName,
      };
      setUser(mapped);
      syncApiAuth(mapped);
      try {
        const { profile: fetched } = await api.getMyProfile();
        setProfile(fetched);
      } catch {
        // Backend Admin SDK may be unconfigured during initial setup
      }
    } catch (err) {
      throw new Error(formatFirebaseAuthError(err));
    }
  };

  const signInGoogle = async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      throw new Error(
        'Google Sign-In requires Firebase Web SDK keys in frontend/.env for project codearena-61fc8.',
      );
    }
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await ensureFirestoreUserDoc(cred.user, cred.user.displayName || 'Coder');
      localStorage.removeItem(DEMO_STORAGE_KEY);
      const mapped = mapFirebaseUser(cred.user);
      setUser(mapped);
      syncApiAuth(mapped);
      await cred.user.getIdToken(true);
      try {
        const { profile: fetched } = await api.getMyProfile();
        setProfile(fetched);
      } catch {
        // Backend Admin SDK may be unconfigured during initial setup
      }
    } catch (err) {
      throw new Error(formatFirebaseAuthError(err));
    }
  };

  const signInDemo = async (displayName = 'Alex Mercer') => {
    if (isFirebaseConfigured) {
      throw new Error('Demo Mode is disabled because Firebase Authentication is configured.');
    }
    const cleanName = displayName.trim() || 'Demo Coder';
    const demoUser: AuthSessionUser = {
      uid: 'demo-user-local',
      email: 'alex.demo@codearena.dev',
      displayName: cleanName,
      isDemo: true,
    };
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoUser));
    setUser(demoUser);
    syncApiAuth(demoUser);
    const { profile: fetched } = await api.getMyProfile();
    setProfile(fetched);
  };

  const logout = async () => {
    localStorage.removeItem(DEMO_STORAGE_KEY);
    if (isFirebaseConfigured && auth && auth.currentUser) {
      await signOut(auth);
    }
    setUser(null);
    setProfile(null);
    syncApiAuth(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        firebaseReady: isFirebaseConfigured,
        health,
        signIn,
        register,
        signInGoogle,
        signInDemo,
        logout,
        refreshProfile,
        setProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
