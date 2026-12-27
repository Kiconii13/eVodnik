import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import type {
  Activity,
  Meeting,
  MeetingItem,
  MeetingFormData,
  MeetingFilters,
  SortOption,
  Material,
} from '../types';
import { sanitizeForFirestore } from '../utils/firestore';
import { getCached, setCached, invalidateCache } from '../utils/cache';

const COLLECTION = 'meetings';
const ITEMS_SUBCOLLECTION = 'items';
const CACHE_KEY_PUBLISHED = 'meetings:published';
const CACHE_KEY_ITEM = 'meetings:item:';
const MAX_RESULTS = 150;

export function filterMeetings(meetings: Meeting[], filters: MeetingFilters): Meeting[] {
  let result = meetings;

  const search = filters.search?.trim().toLowerCase();
  if (search) {
    result = result.filter(
      (m) =>
        (m.title || '').toLowerCase().includes(search) ||
        (m.shortDescription || '').toLowerCase().includes(search) ||
        (m.description || '').toLowerCase().includes(search) ||
        (m.tags || []).some((t) => t.toLowerCase().includes(search)) ||
        (m.goals || []).some((g) => g.toLowerCase().includes(search)) ||
        (m.category || '').toLowerCase().includes(search)
    );
  }

  if (filters.category) result = result.filter((m) => m.category === filters.category);
  if (filters.locationType) result = result.filter((m) => m.locationType === filters.locationType);

  if (filters.ageMin !== undefined) result = result.filter((m) => m.ageMax >= filters.ageMin!);
  if (filters.ageMax !== undefined) result = result.filter((m) => m.ageMin <= filters.ageMax!);
  if (filters.durationMin !== undefined) {
    result = result.filter((m) => m.totalDurationMinutes >= filters.durationMin!);
  }
  if (filters.durationMax !== undefined) {
    result = result.filter((m) => m.totalDurationMinutes <= filters.durationMax!);
  }
  if (filters.participantsMin !== undefined) {
    result = result.filter((m) => m.recommendedParticipantsMax >= filters.participantsMin!);
  }
  if (filters.participantsMax !== undefined) {
    result = result.filter((m) => m.recommendedParticipantsMin <= filters.participantsMax!);
  }

  return result;
}

export function sortMeetings(meetings: Meeting[], sort?: SortOption): Meeting[] {
  const rawField = sort?.field || 'createdAt';
  const field = (rawField === 'durationMinutes' ? 'totalDurationMinutes' : rawField) as keyof Meeting;
  const dir = (sort?.direction || 'desc') === 'asc' ? 1 : -1;

  return [...meetings].sort((a, b) => {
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

export async function getAllPublishedMeetingsCached(forceRefresh = false): Promise<Meeting[]> {
  if (!forceRefresh) {
    const cached = getCached<Meeting[]>(CACHE_KEY_PUBLISHED);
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
    console.warn('Composite indeks za meetings možda još nije deploy-ovan, koristim fallback upit:', err);
    const fallbackQ = query(
      collection(db, COLLECTION),
      where('status', '==', 'PUBLISHED'),
      where('visibility', '==', 'PUBLIC'),
      limit(MAX_RESULTS)
    );
    snapshot = await getDocs(fallbackQ);
  }

  const meetings = sortMeetings(
    snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Meeting)),
    { field: 'createdAt', direction: 'desc' }
  );

  setCached(CACHE_KEY_PUBLISHED, meetings);
  for (const m of meetings) {
    setCached(`${CACHE_KEY_ITEM}${m.id}`, m);
  }
  return meetings;
}

export async function getPublishedMeetings(filters: MeetingFilters, sort?: SortOption) {
  const all = await getAllPublishedMeetingsCached();
  return {
    meetings: sortMeetings(filterMeetings(all, filters), sort),
    lastVisible: null,
  };
}

export async function getMeetingById(id: string, useCache = true): Promise<Meeting | null> {
  if (useCache) {
    const cached = getCached<Meeting>(`${CACHE_KEY_ITEM}${id}`);
    if (cached) return cached;
  }
  const docRef = doc(db, COLLECTION, id);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    const meeting = { id: docSnap.id, ...docSnap.data() } as Meeting;
    setCached(`${CACHE_KEY_ITEM}${id}`, meeting);
    return meeting;
  }
  return null;
}

export async function getMeetingItems(meetingId: string): Promise<MeetingItem[]> {
  const q = query(
    collection(db, COLLECTION, meetingId, ITEMS_SUBCOLLECTION),
    orderBy('order', 'asc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as MeetingItem));
}

function extractReferencedActivityIds(items: MeetingItem[]): string[] {
  const ids = items
    .filter((i) => i.type === 'ACTIVITY' && typeof i.activityId === 'string' && i.activityId.length > 0)
    .map((i) => i.activityId!);
  return [...new Set(ids)];
}

/**
 * Atomski kreira sastanak i sve njegove stavke u jednom writeBatch-u
 * (sprečava napuštene prazne nacrte ako korisnik odustane pre čuvanja).
 */
export async function createMeetingWithItems(
  data: MeetingFormData,
  items: MeetingItem[],
  status: 'DRAFT' | 'PENDING_REVIEW',
  userId: string,
  primaryAuthorName?: string
): Promise<string> {
  const now = new Date().toISOString();
  const totalDurationMinutes = items.reduce((sum, item) => sum + (Number(item.durationMinutes) || 0), 0);
  const referencedActivityIds = extractReferencedActivityIds(items);

  const meetingRef = doc(collection(db, COLLECTION));
  const batch = writeBatch(db);

  batch.set(
    meetingRef,
    sanitizeForFirestore({
      ...data,
      authorIds: [userId],
      primaryAuthorId: userId,
      primaryAuthorName: primaryAuthorName || '',
      totalDurationMinutes,
      referencedActivityIds,
      attachmentIds: [],
      attachmentCount: 0,
      imageIds: [],
      status: 'DRAFT', // Pravila zahtevaju DRAFT pri kreiranju
      createdAt: now,
      updatedAt: now,
    })
  );

  items.forEach((item, index) => {
    const itemRef = doc(collection(db, COLLECTION, meetingRef.id, ITEMS_SUBCOLLECTION));
    const { id: _id, ...rest } = item;
    batch.set(
      itemRef,
      sanitizeForFirestore({
        ...rest,
        meetingId: meetingRef.id,
        order: index,
      })
    );
  });

  await batch.commit();

  if (status === 'PENDING_REVIEW') {
    await updateDoc(meetingRef, {
      status: 'PENDING_REVIEW',
      updatedAt: new Date().toISOString(),
    });
  }

  invalidateCache('meetings:');
  return meetingRef.id;
}

/**
 * Atomski ažurira sastanak, dodaje/menja stavke i BRIŠE uklonjene stavke.
 */
export async function saveMeetingWithItems(
  meetingId: string,
  data: Partial<MeetingFormData & { status: string; visibility: string; reviewNote: string }>,
  items: MeetingItem[],
  deletedItemIds: string[]
): Promise<void> {
  const totalDurationMinutes = items.reduce((sum, item) => sum + (Number(item.durationMinutes) || 0), 0);
  const referencedActivityIds = extractReferencedActivityIds(items);

  const batch = writeBatch(db);
  const meetingRef = doc(db, COLLECTION, meetingId);

  batch.update(
    meetingRef,
    sanitizeForFirestore({
      ...data,
      totalDurationMinutes,
      referencedActivityIds,
      updatedAt: new Date().toISOString(),
    })
  );

  for (const deletedId of deletedItemIds) {
    if (deletedId && !deletedId.startsWith('temp_')) {
      batch.delete(doc(db, COLLECTION, meetingId, ITEMS_SUBCOLLECTION, deletedId));
    }
  }

  items.forEach((item, index) => {
    const { id, ...rest } = item;
    if (!id || id.startsWith('temp_')) {
      const newRef = doc(collection(db, COLLECTION, meetingId, ITEMS_SUBCOLLECTION));
      batch.set(newRef, sanitizeForFirestore({ ...rest, meetingId, order: index }));
    } else {
      const existingRef = doc(db, COLLECTION, meetingId, ITEMS_SUBCOLLECTION, id);
      batch.set(existingRef, sanitizeForFirestore({ ...rest, meetingId, order: index }));
    }
  });

  await batch.commit();
  invalidateCache('meetings:');
}

export async function createMeeting(data: MeetingFormData, userId: string): Promise<string> {
  const now = new Date().toISOString();
  const meetingData = sanitizeForFirestore({
    ...data,
    authorIds: [userId],
    primaryAuthorId: userId,
    totalDurationMinutes: 0,
    referencedActivityIds: [],
    attachmentIds: [],
    attachmentCount: 0,
    imageIds: [],
    status: 'DRAFT',
    createdAt: now,
    updatedAt: now,
  });

  const docRef = await addDoc(collection(db, COLLECTION), meetingData);
  invalidateCache('meetings:');
  return docRef.id;
}

export async function updateMeeting(
  id: string,
  data: Partial<
    MeetingFormData & {
      status: string;
      visibility: string;
      totalDurationMinutes: number;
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
  invalidateCache('meetings:');
}

export async function duplicateMeeting(
  meeting: Meeting,
  items: MeetingItem[],
  userId: string,
  authorName?: string
): Promise<string> {
  const formData: MeetingFormData = {
    title: `${meeting.title} (Kopija)`,
    shortDescription: meeting.shortDescription || '',
    description: meeting.description || '',
    ageMin: meeting.ageMin,
    ageMax: meeting.ageMax,
    recommendedParticipantsMin: meeting.recommendedParticipantsMin,
    recommendedParticipantsMax: meeting.recommendedParticipantsMax,
    locationType: meeting.locationType,
    category: meeting.category,
    tags: [...(meeting.tags || [])],
    goals: [...(meeting.goals || [])],
    preparationNotes: meeting.preparationNotes || '',
    materials: (meeting.materials || []).map((m) => ({ ...m })),
    visibility: 'PRIVATE',
  };

  const clonedItems: MeetingItem[] = items.map((item, idx) => ({
    ...item,
    id: `temp_${Date.now()}_${idx}`,
    meetingId: '',
    order: idx,
    materials: (item.materials || []).map((m) => ({ ...m })),
    localActivityData: item.localActivityData
      ? {
          ...item.localActivityData,
          materials: (item.localActivityData.materials || []).map((m) => ({ ...m })),
        }
      : null,
  }));

  return createMeetingWithItems(formData, clonedItems, 'DRAFT', userId, authorName);
}

export async function deleteMeeting(id: string): Promise<void> {
  const itemsSnapshot = await getDocs(collection(db, COLLECTION, id, ITEMS_SUBCOLLECTION));
  const batch = writeBatch(db);
  for (const itemDoc of itemsSnapshot.docs) {
    batch.delete(doc(db, COLLECTION, id, ITEMS_SUBCOLLECTION, itemDoc.id));
  }
  batch.delete(doc(db, COLLECTION, id));
  await batch.commit();
  invalidateCache('meetings:');
}

export async function getMyMeetings(userId: string): Promise<Meeting[]> {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('authorIds', 'array-contains', userId),
      orderBy('updatedAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Meeting));
  } catch {
    const fallbackQ = query(
      collection(db, COLLECTION),
      where('authorIds', 'array-contains', userId)
    );
    const snapshot = await getDocs(fallbackQ);
    return sortMeetings(
      snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Meeting)),
      { field: 'updatedAt', direction: 'desc' }
    );
  }
}

export async function getAllMeetingsForAdmin(): Promise<Meeting[]> {
  const q = query(collection(db, COLLECTION), orderBy('updatedAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Meeting));
}

/**
 * Objedinjuje materijale iz:
 * 1) Direktnih materijala sastanka
 * 2) Materijala svake stavke (item.materials)
 * 3) Lokalnih aktivnosti (item.localActivityData.materials)
 * 4) Referenciranih aktivnosti iz biblioteke (activityMap[item.activityId].materials)
 */
export function aggregateMeetingMaterials(
  meetingMaterials: Material[] = [],
  items: MeetingItem[] = [],
  activityMap: Record<string, Activity> = {}
): Material[] {
  const materialMap = new Map<string, Material>();

  const addOne = (m: Material) => {
    const cleanName = m.name?.trim();
    if (!cleanName) return;
    const key = cleanName.toLowerCase();
    if (materialMap.has(key)) {
      const existing = materialMap.get(key)!;
      if (
        existing.quantity !== undefined &&
        m.quantity !== undefined &&
        (existing.unit || '').toLowerCase() === (m.unit || '').toLowerCase()
      ) {
        existing.quantity = Number(existing.quantity) + Number(m.quantity);
      }
      if (!existing.group && m.group) {
        existing.group = m.group;
      }
    } else {
      materialMap.set(key, {
        ...m,
        name: cleanName,
        group: m.group || 'ostalo',
      });
    }
  };

  for (const m of meetingMaterials) addOne(m);

  for (const item of items) {
    for (const m of item.materials || []) addOne(m);
    for (const m of item.localActivityData?.materials || []) addOne(m);
    if (item.activityId && activityMap[item.activityId]) {
      for (const m of activityMap[item.activityId].materials || []) addOne(m);
    }
  }

  const order = ['pribor', 'oprema', 'dokumenti', 'ostalo'];
  const groups: Record<string, Material[]> = {
    pribor: [],
    oprema: [],
    dokumenti: [],
    ostalo: [],
  };

  for (const m of materialMap.values()) {
    const g = m.group && groups[m.group] ? m.group : 'ostalo';
    groups[g].push(m);
  }

  return order.flatMap((g) => groups[g]);
}
