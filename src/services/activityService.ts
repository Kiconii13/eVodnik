import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import type { Activity, ActivityFormData, ActivityFilters, SortOption } from '../types';
import { sanitizeForFirestore } from '../utils/firestore';
import { getCached, setCached, invalidateCache } from '../utils/cache';

const COLLECTION = 'activities';
const CACHE_KEY_PUBLISHED = 'activities:published';
const CACHE_KEY_ITEM = 'activities:item:';
const MAX_RESULTS = 150;

export function filterActivities(activities: Activity[], filters: ActivityFilters): Activity[] {
  let result = activities;

  const search = filters.search?.trim().toLowerCase();
  if (search) {
    result = result.filter(
      (a) =>
        (a.title || '').toLowerCase().includes(search) ||
        (a.shortDescription || '').toLowerCase().includes(search) ||
        (a.description || '').toLowerCase().includes(search) ||
        (a.tags || []).some((t) => t.toLowerCase().includes(search)) ||
        (a.outcomes || []).some((o) => o.toLowerCase().includes(search)) ||
        (a.category || '').toLowerCase().includes(search)
    );
  }

  if (filters.category) result = result.filter((a) => a.category === filters.category);
  if (filters.locationType) result = result.filter((a) => a.locationType === filters.locationType);
  if (filters.preparationLevel) result = result.filter((a) => a.preparationLevel === filters.preparationLevel);

  if (filters.ageMin !== undefined) result = result.filter((a) => a.ageMax >= filters.ageMin!);
  if (filters.ageMax !== undefined) result = result.filter((a) => a.ageMin <= filters.ageMax!);
  if (filters.durationMin !== undefined) result = result.filter((a) => a.durationMinutes >= filters.durationMin!);
  if (filters.durationMax !== undefined) result = result.filter((a) => a.durationMinutes <= filters.durationMax!);
  if (filters.participantsMin !== undefined) {
    result = result.filter((a) => a.recommendedParticipantsMax >= filters.participantsMin!);
  }
  if (filters.participantsMax !== undefined) {
    result = result.filter((a) => a.recommendedParticipantsMin <= filters.participantsMax!);
  }
  if (filters.maxCost !== undefined) result = result.filter((a) => a.estimatedCost <= filters.maxCost!);

  return result;
}

export function sortActivities(activities: Activity[], sort?: SortOption): Activity[] {
  const field = sort?.field || 'createdAt';
  const dir = (sort?.direction || 'desc') === 'asc' ? 1 : -1;

  return [...activities].sort((a, b) => {
    const av = a[field];
    const bv = b[field];

    if (typeof av === 'string' && typeof bv === 'string') {
      return av.localeCompare(bv, 'sr') * dir;
    }

    const numA = typeof av === 'number' ? av : 0;
    const numB = typeof bv === 'number' ? bv : 0;
    return (numA - numB) * dir;
  });
}

/**
 * Povlači sve javno objavljene aktivnosti i kešira ih u memoriji (5 min).
 * Pretraga i filtriranje na klijentu zatim koštaju 0 Firestore reads!
 */
export async function getAllPublishedActivitiesCached(forceRefresh = false): Promise<Activity[]> {
  if (!forceRefresh) {
    const cached = getCached<Activity[]>(CACHE_KEY_PUBLISHED);
    if (cached) return cached;
  }

  let snapshot;
  try {
    const q = query(
      collection(db, COLLECTION),
      where('status', '==', 'PUBLISHED'),
      where('visibility', '==', 'PUBLIC'),
      orderBy('createdAt', 'desc'),
      limit(MAX_RESULTS)
    );
    snapshot = await getDocs(q);
  } catch (err) {
    // Graceful fallback ako composite indeks još nije deploy-ovan na projektu
    console.warn('Composite indeks za activities možda još nije deploy-ovan, koristim fallback upit:', err);
    const fallbackQ = query(
      collection(db, COLLECTION),
      where('status', '==', 'PUBLISHED'),
      where('visibility', '==', 'PUBLIC'),
      limit(MAX_RESULTS)
    );
    snapshot = await getDocs(fallbackQ);
  }

  const activities = sortActivities(
    snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Activity)),
    { field: 'createdAt', direction: 'desc' }
  );

  setCached(CACHE_KEY_PUBLISHED, activities);
  for (const act of activities) {
    setCached(`${CACHE_KEY_ITEM}${act.id}`, act);
  }
  return activities;
}

export async function getPublishedActivities(filters: ActivityFilters, sort?: SortOption) {
  const all = await getAllPublishedActivitiesCached();
  const filtered = filterActivities(all, filters);
  const sorted = sortActivities(filtered, sort);
  return { activities: sorted, lastVisible: null };
}

export async function getActivityById(id: string, useCache = true): Promise<Activity | null> {
  if (useCache) {
    const cached = getCached<Activity>(`${CACHE_KEY_ITEM}${id}`);
    if (cached) return cached;
  }
  const docRef = doc(db, COLLECTION, id);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    const activity = { id: docSnap.id, ...docSnap.data() } as Activity;
    setCached(`${CACHE_KEY_ITEM}${id}`, activity);
    return activity;
  }
  return null;
}

export async function createActivity(
  data: ActivityFormData,
  userId: string,
  primaryAuthorName?: string
): Promise<string> {
  const now = new Date().toISOString();
  const activityData = sanitizeForFirestore({
    ...data,
    authorIds: [userId],
    primaryAuthorId: userId,
    primaryAuthorName: primaryAuthorName || '',
    attachmentIds: [],
    attachmentCount: 0,
    imageIds: [],
    status: 'DRAFT',
    createdAt: now,
    updatedAt: now,
  });

  const docRef = await addDoc(collection(db, COLLECTION), activityData);
  invalidateCache('activities:');
  return docRef.id;
}

export async function updateActivity(
  id: string,
  data: Partial<
    ActivityFormData & {
      status: string;
      visibility: string;
      reviewNote: string;
      attachmentCount: number;
    }
  >
): Promise<void> {
  const docRef = doc(db, COLLECTION, id);
  const cleanData = sanitizeForFirestore({
    ...data,
    updatedAt: new Date().toISOString(),
  });
  await updateDoc(docRef, cleanData);
  invalidateCache('activities:');
}

export async function duplicateActivity(
  activity: Activity,
  userId: string,
  authorName?: string
): Promise<string> {
  const formData: ActivityFormData = {
    title: `${activity.title} (Kopija)`,
    shortDescription: activity.shortDescription || '',
    description: activity.description || '',
    instructions: activity.instructions || '',
    ageMin: activity.ageMin,
    ageMax: activity.ageMax,
    recommendedParticipantsMin: activity.recommendedParticipantsMin,
    recommendedParticipantsMax: activity.recommendedParticipantsMax,
    durationMinutes: activity.durationMinutes,
    locationType: activity.locationType,
    category: activity.category,
    tags: [...(activity.tags || [])],
    outcomes: [...(activity.outcomes || [])],
    preparationLevel: activity.preparationLevel || 'minimal',
    estimatedCost: activity.estimatedCost || 0,
    safetyNotes: activity.safetyNotes || '',
    materials: (activity.materials || []).map((m) => ({ ...m })),
    visibility: 'PRIVATE',
  };
  return createActivity(formData, userId, authorName);
}

export async function deleteActivity(id: string): Promise<void> {
  const docRef = doc(db, COLLECTION, id);
  await deleteDoc(docRef);
  invalidateCache('activities:');
}

export async function archiveActivity(id: string): Promise<void> {
  await updateActivity(id, { status: 'ARCHIVED' });
}

export async function getMyActivities(userId: string): Promise<Activity[]> {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('authorIds', 'array-contains', userId),
      orderBy('updatedAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Activity));
  } catch {
    const fallbackQ = query(
      collection(db, COLLECTION),
      where('authorIds', 'array-contains', userId)
    );
    const snapshot = await getDocs(fallbackQ);
    return sortActivities(
      snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Activity)),
      { field: 'updatedAt', direction: 'desc' }
    );
  }
}

export async function getAllActivitiesForAdmin(): Promise<Activity[]> {
  const q = query(collection(db, COLLECTION), orderBy('updatedAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Activity));
}
