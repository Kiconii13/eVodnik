import type {
  CategoryType,
  LocationType,
  PreparationLevel,
  ActivityStatus,
  MeetingItemType,
} from '../types';

export const CATEGORY_LABELS: Record<CategoryType, string> = {
  energizer: 'Energizer',
  team_building: 'Timski rad',
  educational: 'Edukativna',
  creative: 'Kreativna',
  physical: 'Fizička',
  logical: 'Logička',
  orientation: 'Orijentaciona',
  discussion: 'Diskusija',
  skill: 'Veština',
  other: 'Ostalo',
};

export const CATEGORY_ICONS: Record<CategoryType, string> = {
  energizer: '⚡',
  team_building: '🤝',
  educational: '📖',
  creative: '🎨',
  physical: '🏃',
  logical: '🧩',
  orientation: '🧭',
  discussion: '🔥',
  skill: '🪢',
  other: '🌿',
};

export const LOCATION_LABELS: Record<LocationType, string> = {
  indoor: 'Unutra',
  outdoor: 'U prirodi',
  both: 'Unutra ili napolju',
  indoor_preferred: 'Pretežno unutra',
  outdoor_preferred: 'Pretežno u prirodi',
};

export const LOCATION_ICONS: Record<LocationType, string> = {
  indoor: '🏠',
  outdoor: '🌲',
  both: '🌲🏠',
  indoor_preferred: '🏠',
  outdoor_preferred: '⛺',
};

export const PREP_LABELS: Record<PreparationLevel, string> = {
  minimal: 'Minimalna',
  moderate: 'Umerena',
  extensive: 'Obimna',
};

export const STATUS_LABELS: Record<ActivityStatus, string> = {
  DRAFT: 'Nacrt',
  PENDING_REVIEW: 'Na pregledu',
  PUBLISHED: 'Objavljeno',
  ARCHIVED: 'Arhivirano',
};

export const STATUS_BADGE_CLASSES: Record<ActivityStatus, string> = {
  PUBLISHED: 'badge badge-forest',
  DRAFT: 'badge badge-gray',
  PENDING_REVIEW: 'badge badge-amber',
  ARCHIVED: 'badge badge-red',
};

export const MATERIAL_GROUP_LABELS: Record<string, string> = {
  pribor: 'Pribor',
  oprema: 'Oprema',
  dokumenti: 'Dokumenti i karte',
  ostalo: 'Ostalo',
};

export const MEETING_ITEM_META: Record<
  MeetingItemType,
  { label: string; icon: string; borderClass: string; bgClass: string; defaultDuration: number; defaultTitle: string }
> = {
  OPENING: {
    label: 'Otvaranje',
    icon: '🚩',
    borderClass: 'border-l-[var(--forest-600)]',
    bgClass: 'bg-[var(--forest-100)]/60',
    defaultDuration: 10,
    defaultTitle: 'Zbor i otvaranje sastanka',
  },
  ACTIVITY: {
    label: 'Aktivnost',
    icon: '🧭',
    borderClass: 'border-l-[#2E6B7A]',
    bgClass: 'bg-[#E6F0F2]/55 dark:bg-[#1A2F34]/60',
    defaultDuration: 20,
    defaultTitle: 'Nova aktivnost',
  },
  BREAK: {
    label: 'Pauza',
    icon: '☕',
    borderClass: 'border-l-[var(--amber-500)]',
    bgClass: 'bg-[var(--amber-100)]/65',
    defaultDuration: 10,
    defaultTitle: 'Pauza i osveženje',
  },
  CLOSING: {
    label: 'Zatvaranje',
    icon: '🔥',
    borderClass: 'border-l-[var(--wood-500)]',
    bgClass: 'bg-[var(--wood-100)]/75',
    defaultDuration: 10,
    defaultTitle: 'Zbor i završna reč',
  },
  CUSTOM: {
    label: 'Prilagođeno',
    icon: '🪵',
    borderClass: 'border-l-[var(--border-strong)]',
    bgClass: 'bg-[var(--bg-surface-muted)]/60',
    defaultDuration: 10,
    defaultTitle: 'Prilagođena stavka',
  },
};

export interface ScoutAgeGroup {
  id: 'poletarci' | 'mladji' | 'stariji' | 'brdjani';
  label: string;
  shortLabel: string;
  range: string;
  ageMin: number;
  ageMax: number;
  icon: string;
}

export const SCOUT_AGE_GROUPS: ScoutAgeGroup[] = [
  {
    id: 'poletarci',
    label: 'Poletarci i pčelice',
    shortLabel: 'Poletarci',
    range: '7–10 god',
    ageMin: 7,
    ageMax: 10,
    icon: '🐝',
  },
  {
    id: 'mladji',
    label: 'Mlađi izviđači i planinke',
    shortLabel: 'Mlađi izviđači',
    range: '11–14 god',
    ageMin: 11,
    ageMax: 14,
    icon: '🌲',
  },
  {
    id: 'stariji',
    label: 'Stariji izviđači i planinke',
    shortLabel: 'Stariji izviđači',
    range: '15–18 god',
    ageMin: 15,
    ageMax: 18,
    icon: '⛰️',
  },
  {
    id: 'brdjani',
    label: 'Brđani i brđanke',
    shortLabel: 'Brđani',
    range: '19+ god',
    ageMin: 19,
    ageMax: 99,
    icon: '🔥',
  },
];

export const SCOUT_JOURNEY_STEPS = [
  { step: '01', title: 'Pronađi', desc: 'Filtriraj po uzrastu, trajanju i terenu', icon: '🔍' },
  { step: '02', title: 'Izaberi', desc: 'Ubaci proverene aktivnosti u tok', icon: '🧭' },
  { step: '03', title: 'Prilagodi', desc: 'Kloniraj i uredi za svoj vod ili jato', icon: '🪓' },
  { step: '04', title: 'Sačuvaj', desc: 'Obeleži favorite i pripremi materijale', icon: '🔖' },
  { step: '05', title: 'Sprovedi', desc: 'Koristi tajmer i ček-listu uživo', icon: '⏱️' },
  { step: '06', title: 'Podeli', desc: 'Pošalji link ili odštampaj plan', icon: '🏕️' },
];

export function formatDuration(minutes: number): string {
  if (!minutes || minutes <= 0) return '0 min';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

export function formatClockOffset(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
