import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getActivityById, getAllPublishedActivitiesCached } from '../services/activityService';
import { getMeetingById, getAllPublishedMeetingsCached } from '../services/meetingService';
import type { Activity, Meeting } from '../types';
import { CardGridSkeleton, EmptyState } from '../components/CommonStates';
import { BookmarkButton } from '../components/BookmarkButton';
import {
  CATEGORY_ICONS,
  CATEGORY_LABELS,
  LOCATION_LABELS,
  formatDuration,
} from '../constants/scout';
import { HiClock, HiUsers, HiLocationMarker } from 'react-icons/hi';

export function SavedPage() {
  const { appUser } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'activities' | 'meetings'>('activities');
  const [activities, setActivities] = useState<Activity[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);

  const savedActIds = appUser?.savedActivityIds || [];
  const savedMeetIds = appUser?.savedMeetingIds || [];

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [allActs, allMeets] = await Promise.all([
          savedActIds.length > 0 ? getAllPublishedActivitiesCached() : Promise.resolve([]),
          savedMeetIds.length > 0 ? getAllPublishedMeetingsCached() : Promise.resolve([]),
        ]);

        const actMap = new Map(allActs.map((a) => [a.id, a]));
        const resolvedActs: Activity[] = [];
        for (const id of savedActIds) {
          const found = actMap.get(id) || (await getActivityById(id).catch(() => null));
          if (found) resolvedActs.push(found);
        }

        const meetMap = new Map(allMeets.map((m) => [m.id, m]));
        const resolvedMeets: Meeting[] = [];
        for (const id of savedMeetIds) {
          const found = meetMap.get(id) || (await getMeetingById(id).catch(() => null));
          if (found) resolvedMeets.push(found);
        }

        if (!active) return;
        setActivities(resolvedActs);
        setMeetings(resolvedMeets);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [savedActIds.join(','), savedMeetIds.join(',')]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 animate-fade-up">
      <div className="mb-6">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--wood-600)]">
          Tvoj ranc za teren
        </span>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)] mt-1">
          Sačuvani sadržaj
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Brz pristup omiljenim aktivnostima i sastancima — sinhronizovano sa tvojim nalogom.
        </p>
      </div>

      {/* Tabs */}
      <div className="inline-flex p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] mb-6">
        <button
          type="button"
          onClick={() => setTab('activities')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
            tab === 'activities'
              ? 'bg-[var(--bg-surface)] text-[var(--forest-700)] shadow-xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Aktivnosti ({savedActIds.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('meetings')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
            tab === 'meetings'
              ? 'bg-[var(--bg-surface)] text-[var(--forest-700)] shadow-xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Sastanci ({savedMeetIds.length})
        </button>
      </div>

      {loading ? (
        <CardGridSkeleton count={3} />
      ) : tab === 'activities' ? (
        activities.length === 0 ? (
          <EmptyState
            icon="🔖"
            title="Nema sačuvanih aktivnosti"
            description="Klikni na ikonicu obeleživača na bilo kojoj aktivnosti da bi je sačuvao za kasnije."
            action={{ label: 'Pretraži aktivnosti', onClick: () => navigate('/activities') }}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {activities.map((activity) => (
              <Link
                key={activity.id}
                to={`/activities/${activity.id}`}
                className="card card-wood-top card-interactive p-5 flex flex-col group"
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <span className="badge badge-forest">
                    {CATEGORY_ICONS[activity.category]} {CATEGORY_LABELS[activity.category]}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-[var(--text-muted)] flex items-center gap-1">
                      <HiClock className="w-3.5 h-3.5" />
                      {formatDuration(activity.durationMinutes)}
                    </span>
                    <BookmarkButton type="activity" id={activity.id} compact />
                  </div>
                </div>
                <h3 className="font-display text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--forest-700)] mb-1.5">
                  {activity.title}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] line-clamp-2 mb-4 flex-1">
                  {activity.shortDescription}
                </p>
                <div className="flex flex-wrap gap-3 text-xs text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
                  <span>🎯 {activity.ageMin}–{activity.ageMax} god</span>
                  <span className="flex items-center gap-1">
                    <HiUsers className="w-3.5 h-3.5" />
                    {activity.recommendedParticipantsMin}–{activity.recommendedParticipantsMax}
                  </span>
                  <span className="flex items-center gap-1">
                    <HiLocationMarker className="w-3.5 h-3.5" />
                    {LOCATION_LABELS[activity.locationType]}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )
      ) : meetings.length === 0 ? (
        <EmptyState
          icon="🗺️"
          title="Nema sačuvanih sastanaka"
          description="Sačuvaj kompletne sastanke koje želiš da sprovedeš sa svojim vodom ili jatom."
          action={{ label: 'Pretraži sastanke', onClick: () => navigate('/meetings') }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {meetings.map((meeting) => (
            <Link
              key={meeting.id}
              to={`/meetings/${meeting.id}`}
              className="card card-wood-top card-interactive p-5 flex flex-col group"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <span className="badge badge-river">
                  {CATEGORY_ICONS[meeting.category]} {CATEGORY_LABELS[meeting.category]}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-[var(--text-muted)] flex items-center gap-1">
                    <HiClock className="w-3.5 h-3.5" />
                    {formatDuration(meeting.totalDurationMinutes)}
                  </span>
                  <BookmarkButton type="meeting" id={meeting.id} compact />
                </div>
              </div>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--forest-700)] mb-1.5">
                {meeting.title}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] line-clamp-2 mb-4 flex-1">
                {meeting.shortDescription}
              </p>
              <div className="flex flex-wrap gap-3 text-xs text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
                <span>🎯 {meeting.ageMin}–{meeting.ageMax} god</span>
                <span className="flex items-center gap-1">
                  <HiLocationMarker className="w-3.5 h-3.5" />
                  {LOCATION_LABELS[meeting.locationType]}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
