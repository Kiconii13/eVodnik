import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase/config';
import type { AppUser } from '../types';
import { toggleSavedActivityInDb, toggleSavedMeetingInDb } from '../services/userService';
import { invalidateCache } from '../utils/cache';

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  appUser: AppUser | null;
  loading: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshAppUser: () => Promise<void>;
  toggleSavedActivity: (activityId: string) => Promise<boolean>;
  toggleSavedMeeting: (meetingId: string) => Promise<boolean>;
  updateLocalUser: (patch: Partial<AppUser>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [claimIsAdmin, setClaimIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const checkAdminClaim = async (fbUser: FirebaseUser): Promise<boolean> => {
    try {
      const tokenResult = await fbUser.getIdTokenResult();
      return tokenResult.claims.role === 'admin';
    } catch {
      return false;
    }
  };

  const fetchAppUser = async (fbUser: FirebaseUser): Promise<AppUser | null> => {
    try {
      const userDoc = await getDoc(doc(db, 'users', fbUser.uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        return {
          uid: fbUser.uid,
          displayName: data.displayName || fbUser.displayName || 'Nepoznat korisnik',
          email: data.email || fbUser.email || '',
          photoURL: data.photoURL || fbUser.photoURL || undefined,
          troopName: data.troopName || '',
          savedActivityIds: Array.isArray(data.savedActivityIds) ? data.savedActivityIds : [],
          savedMeetingIds: Array.isArray(data.savedMeetingIds) ? data.savedMeetingIds : [],
          role: data.role || 'user',
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt || new Date().toISOString(),
        } as AppUser;
      }
      return null;
    } catch {
      return null;
    }
  };

  const ensureUserDoc = async (fbUser: FirebaseUser): Promise<AppUser> => {
    const existing = await fetchAppUser(fbUser);
    if (existing) return existing;

    const now = new Date().toISOString();
    const newUser: Omit<AppUser, 'uid'> = {
      displayName: fbUser.displayName || 'Nepoznat korisnik',
      email: fbUser.email || '',
      photoURL: fbUser.photoURL || '',
      troopName: '',
      savedActivityIds: [],
      savedMeetingIds: [],
      role: 'user',
      createdAt: now,
      updatedAt: now,
    };
    await setDoc(doc(db, 'users', fbUser.uid), newUser);
    return { uid: fbUser.uid, ...newUser };
  };

  const refreshAppUser = async () => {
    if (firebaseUser) {
      await firebaseUser.getIdToken(true);
      const [claimAdmin, user] = await Promise.all([
        checkAdminClaim(firebaseUser),
        fetchAppUser(firebaseUser),
      ]);
      setClaimIsAdmin(claimAdmin);
      setAppUser(user);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        const [claimAdmin, user] = await Promise.all([
          checkAdminClaim(fbUser),
          fetchAppUser(fbUser),
        ]);
        setClaimIsAdmin(claimAdmin);
        setAppUser(user);
      } else {
        setClaimIsAdmin(false);
        setAppUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    const [claimAdmin, user] = await Promise.all([
      checkAdminClaim(result.user),
      ensureUserDoc(result.user),
    ]);
    setClaimIsAdmin(claimAdmin);
    setAppUser(user);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    invalidateCache();
  };

  const updateLocalUser = (patch: Partial<AppUser>) => {
    setAppUser((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const toggleSavedActivity = async (activityId: string): Promise<boolean> => {
    if (!appUser) throw new Error('Prijavi se da bi sačuvao sadržaj.');
    const current = appUser.savedActivityIds || [];
    const willSave = !current.includes(activityId);
    const next = willSave ? [...current, activityId] : current.filter((id) => id !== activityId);
    updateLocalUser({ savedActivityIds: next });
    try {
      await toggleSavedActivityInDb(appUser.uid, activityId, willSave);
      return willSave;
    } catch (err) {
      updateLocalUser({ savedActivityIds: current });
      throw err;
    }
  };

  const toggleSavedMeeting = async (meetingId: string): Promise<boolean> => {
    if (!appUser) throw new Error('Prijavi se da bi sačuvao sadržaj.');
    const current = appUser.savedMeetingIds || [];
    const willSave = !current.includes(meetingId);
    const next = willSave ? [...current, meetingId] : current.filter((id) => id !== meetingId);
    updateLocalUser({ savedMeetingIds: next });
    try {
      await toggleSavedMeetingInDb(appUser.uid, meetingId, willSave);
      return willSave;
    } catch (err) {
      updateLocalUser({ savedMeetingIds: current });
      throw err;
    }
  };

  const isAdmin = claimIsAdmin || appUser?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        appUser,
        loading,
        isAdmin,
        signInWithGoogle,
        signOut,
        refreshAppUser,
        toggleSavedActivity,
        toggleSavedMeeting,
        updateLocalUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth mora biti korišćen unutar AuthProvider-a');
  }
  return ctx;
}
