// ============================================
// Tipovi za eVodnik aplikaciju
// ============================================

// --- Auth & User ---

export type UserRole = 'user' | 'admin';

export interface AppUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  troopName?: string;
  savedActivityIds?: string[];
  savedMeetingIds?: string[];
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

// --- Activity ---

export type ActivityStatus = 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'ARCHIVED';
export type ActivityVisibility = 'PRIVATE' | 'PUBLIC';

export type LocationType =
  | 'indoor'
  | 'outdoor'
  | 'both'
  | 'indoor_preferred'
  | 'outdoor_preferred';

export type CategoryType =
  | 'energizer'
  | 'team_building'
  | 'educational'
  | 'creative'
  | 'physical'
  | 'logical'
  | 'orientation'
  | 'discussion'
  | 'skill'
  | 'other';

export type PreparationLevel = 'minimal' | 'moderate' | 'extensive';

export interface Material {
  id?: string;
  name: string;
  quantity?: number;
  unit?: string;
  notes?: string;
  group?: 'pribor' | 'oprema' | 'dokumenti' | 'ostalo';
}

export interface Attachment {
  id: string;
  name: string;
  /** Base64 data URL — fajl se čuva u Firestore dokumentu (free tier, bez Firebase Storage-a) */
  dataUrl: string;
  contentType: string;
  size: number;
  uploadedBy: string;
  createdAt: string;
  parentType: 'activity' | 'meeting';
  parentId: string;
}

export interface Activity {
  id: string;
  title: string;
  shortDescription: string;
  description: string;
  instructions: string;
  authorIds: string[];
  primaryAuthorId: string;
  primaryAuthorName?: string;
  ageMin: number;
  ageMax: number;
  recommendedParticipantsMin: number;
  recommendedParticipantsMax: number;
  durationMinutes: number;
  locationType: LocationType;
  category: CategoryType;
  tags: string[];
  outcomes: string[];
  preparationLevel: PreparationLevel;
  estimatedCost: number;
  safetyNotes: string;
  materials: Material[];
  attachmentIds: string[];
  attachmentCount?: number;
  imageIds: string[];
  visibility: ActivityVisibility;
  status: ActivityStatus;
  reviewNote?: string;
  createdAt: string;
  updatedAt: string;
}

// --- Meeting ---

export type MeetingStatus = 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'ARCHIVED';
export type MeetingVisibility = 'PRIVATE' | 'PUBLIC';

export interface Meeting {
  id: string;
  title: string;
  shortDescription: string;
  description: string;
  authorIds: string[];
  primaryAuthorId: string;
  primaryAuthorName?: string;
  ageMin: number;
  ageMax: number;
  recommendedParticipantsMin: number;
  recommendedParticipantsMax: number;
  locationType: LocationType;
  category: CategoryType;
  tags: string[];
  goals: string[];
  preparationNotes: string;
  materials: Material[];
  totalDurationMinutes: number;
  referencedActivityIds?: string[];
  attachmentIds: string[];
  attachmentCount?: number;
  imageIds: string[];
  visibility: MeetingVisibility;
  status: MeetingStatus;
  reviewNote?: string;
  createdAt: string;
  updatedAt: string;
}

// --- Meeting Item ---

export type MeetingItemType = 'OPENING' | 'ACTIVITY' | 'BREAK' | 'CLOSING' | 'CUSTOM';

export interface LocalActivityData {
  title: string;
  shortDescription: string;
  description: string;
  instructions: string;
  durationMinutes: number;
  materials: Material[];
  ageMin?: number;
  ageMax?: number;
  locationType?: LocationType;
  category?: CategoryType;
  tags?: string[];
  outcomes?: string[];
}

export interface MeetingItem {
  id: string;
  meetingId: string;
  type: MeetingItemType;
  order: number;
  title: string;
  description: string;
  durationMinutes: number;
  activityId: string | null;
  localActivityData: LocalActivityData | null;
  materials: Material[];
  notes: string;
}

// --- Search & Filter ---

export interface ActivityFilters {
  search: string;
  ageMin?: number;
  ageMax?: number;
  durationMin?: number;
  durationMax?: number;
  locationType?: LocationType;
  category?: CategoryType;
  preparationLevel?: PreparationLevel;
  maxCost?: number;
  participantsMin?: number;
  participantsMax?: number;
}

export interface MeetingFilters {
  search: string;
  ageMin?: number;
  ageMax?: number;
  durationMin?: number;
  durationMax?: number;
  locationType?: LocationType;
  category?: CategoryType;
  participantsMin?: number;
  participantsMax?: number;
}

export interface SortOption {
  field: 'createdAt' | 'updatedAt' | 'title' | 'durationMinutes' | 'estimatedCost';
  direction: 'asc' | 'desc';
}

// --- Saved Content ---

export interface SavedContent {
  userId: string;
  activityIds: string[];
  meetingIds: string[];
}

// --- Form Data (for creation/editing) ---

export interface ActivityFormData {
  title: string;
  shortDescription: string;
  description: string;
  instructions: string;
  ageMin: number;
  ageMax: number;
  recommendedParticipantsMin: number;
  recommendedParticipantsMax: number;
  durationMinutes: number;
  locationType: LocationType;
  category: CategoryType;
  tags: string[];
  outcomes: string[];
  preparationLevel: PreparationLevel;
  estimatedCost: number;
  safetyNotes: string;
  materials: Material[];
  visibility: ActivityVisibility;
}

export interface MeetingFormData {
  title: string;
  shortDescription: string;
  description: string;
  ageMin: number;
  ageMax: number;
  recommendedParticipantsMin: number;
  recommendedParticipantsMax: number;
  locationType: LocationType;
  category: CategoryType;
  tags: string[];
  goals: string[];
  preparationNotes: string;
  materials: Material[];
  visibility: MeetingVisibility;
}
