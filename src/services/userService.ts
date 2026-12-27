import {
  doc,
  getDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  collection,
  getDocs,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import type { AppUser } from '../types';
import { sanitizeForFirestore } from '../utils/firestore';

export async function getUserProfile(uid: string): Promise<AppUser | null> {
  const docRef = doc(db, 'users', uid);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return { uid: docSnap.id, ...docSnap.data() } as AppUser;
  }
  return null;
}

export async function updateUserProfile(
  uid: string,
  data: Partial<Pick<AppUser, 'displayName' | 'photoURL' | 'troopName'>>
): Promise<void> {
  const docRef = doc(db, 'users', uid);
  await updateDoc(
    docRef,
    sanitizeForFirestore({
      ...data,
      updatedAt: new Date().toISOString(),
    })
  );
}

export async function toggleSavedActivityInDb(
  uid: string,
  activityId: string,
  save: boolean
): Promise<void> {
  const docRef = doc(db, 'users', uid);
  await updateDoc(docRef, {
    savedActivityIds: save ? arrayUnion(activityId) : arrayRemove(activityId),
    updatedAt: new Date().toISOString(),
  });
}

export async function toggleSavedMeetingInDb(
  uid: string,
  meetingId: string,
  save: boolean
): Promise<void> {
  const docRef = doc(db, 'users', uid);
  await updateDoc(docRef, {
    savedMeetingIds: save ? arrayUnion(meetingId) : arrayRemove(meetingId),
    updatedAt: new Date().toISOString(),
  });
}

export async function getAllUsers(): Promise<AppUser[]> {
  const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ uid: d.id, ...d.data() } as AppUser));
}
