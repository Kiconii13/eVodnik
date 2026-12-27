import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  getAllPublishedMeetingsCached,
  filterMeetings,
  sortMeetings,
} from '../services/meetingService';
import type { Meeting, MeetingFilters, SortOption, CategoryType, LocationType } from '../types';
import { CardGridSkeleton, EmptyState, ErrorMessage } from '../components/CommonStates';
import { BookmarkButton } from '../components/BookmarkButton';
import {
  CATEGORY_ICONS,
  CATEGORY_LABELS,
  LOCATION_LABELS,
  SCOUT_AGE_GROUPS,
  formatDuration,
} from '../constants/scout';
import { HiSearch, HiFilter, HiX, HiPlus, HiClock, HiUsers, HiLocationMarker } from 'react-icons/hi';

export function MeetingsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [allMeetings, setAllMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState<MeetingFilters>(() => ({
    search: searchParams.get('search') || '',
    category: (searchParams.get('category') as CategoryType) || undefined,
    locationType: (searchParams.get('location') as LocationType) || undefined,
    ageMin: searchParams.get('ageMin') ? Number(searchParams.get('ageMin')) : undefined,
    ageMax: searchParams.get('ageMax') ? Number(searchParams.get('ageMax')) : undefined,
  }));

  const [sort, setSort] = useState<SortOption>({ field: 'createdAt', direction: 'desc' });

  useEffect(() => {
    loadMeetings();
  }, []);

  async function loadMeetings(forceRefresh = false) {
    setLoading(true);
    setError(null);
    try {
      const data = await getAllPublishedMeetingsCached(forceRefresh);
      setAllMeetings(data);
    } catch (err) {
      setError('Nije moguće učitati sastanke. Pokušaj ponovo.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const meetings = useMemo(() => {
    return sortMeetings(filterMeetings(allMeetings, filters), sort);
  }, [allMeetings, filters, sort]);

  function updateFilter<K extends keyof MeetingFilters>(key: K, value: MeetingFilters[K]) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  const activeFilterCount = Object.entries(filters).filter(
    ([k, v]) => k !== 'search' && v !== undefined && v !== ''
  ).length;

  const isAgePresetActive = (min: number, max: number) =>
    filters.ageMin === min && filters.ageMax === max;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--wood-600)]">
            Kompletni planovi
          </span>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)] mt-1">
            Sastanci
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Gotovi vodni i jatni sastanci sa satnicom, tajmerom i spiskom materijala.
          </p>
        </div>
        <Link to="/meetings/new" className="btn btn-primary self-start sm:self-auto">
          <HiPlus className="w-4 h-4" /> Novi sastanak
        </Link>
      </div>

      {/* Scout Age-Group Presets */}
      <div className="flex flex-wrap gap-2 mb-5">
        <button
          type="button"
          onClick={() => setFilters((prev) => ({ ...prev, ageMin: undefined, ageMax: undefined }))}
          className={`badge py-1.5 px-3.5 text-xs transition-all cursor-pointer ${
            filters.ageMin === undefined && filters.ageMax === undefined
              ? 'bg-[var(--forest-700)] text-white border border-transparent shadow-xs'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:border-[var(--forest-500)]'
          }`}
        >
          Svi uzrasti
        </button>
        {SCOUT_AGE_GROUPS.map((g) => {
          const active = isAgePresetActive(g.ageMin, g.ageMax);
          return (
            <button
              key={g.id}
              type="button"
              onClick={() =>
                setFilters((prev) =>
                  active
                    ? { ...prev, ageMin: undefined, ageMax: undefined }
                    : { ...prev, ageMin: g.ageMin, ageMax: g.ageMax }
                )
              }
              className={`badge py-1.5 px-3.5 text-xs transition-all cursor-pointer ${
                active
                  ? 'bg-[var(--forest-700)] text-white border border-transparent shadow-xs'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:border-[var(--forest-500)]'
              }`}
            >
              <span>{g.icon}</span>
              <span>{g.shortLabel}</span>
              <span className="opacity-75">{g.range}</span>
            </button>
          );
        })}
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <HiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Pretraži sastanke po nazivu, ciljevima ili tagu..."
            className="input-field pl-10"
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => updateFilter('search', '')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label="Obriši pretragu"
            >
              <HiX className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowFilters((prev) => !prev)}
          className={`btn ${showFilters ? 'btn-primary' : 'btn-secondary'}`}
        >
          <HiFilter className="w-4 h-4" />
          <span>Filteri</span>
          {activeFilterCount > 0 && (
            <span className="ml-1 px-1.5 py-0.5 text-[10px] rounded-full bg-[var(--amber-500)] text-white">
              {activeFilterCount}
            </span>
          )}
        </button>
        <select
          className="input-field sm:w-auto"
          aria-label="Sortiranje sastanaka"
          value={`${sort.field}-${sort.direction}`}
          onChange={(e) => {
            const [field, direction] = e.target.value.split('-') as [
              SortOption['field'],
              SortOption['direction'],
            ];
            setSort({ field, direction });
          }}
        >
          <option value="createdAt-desc">Najnovije</option>
          <option value="createdAt-asc">Najstarije</option>
          <option value="title-asc">Naziv A–Š</option>
          <option value="title-desc">Naziv Š–A</option>
          <option value="durationMinutes-asc">Najkraći</option>
          <option value="durationMinutes-desc">Najduži</option>
        </select>
      </div>

      {showFilters && (
        <div className="card p-5 mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-up">
          <div>
            <label className="label">Kategorija</label>
            <select
              className="input-field"
              value={filters.category || ''}
              onChange={(e) =>
                updateFilter('category', (e.target.value || undefined) as CategoryType | undefined)
              }
            >
              <option value="">Sve</option>
              {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Lokacija</label>
            <select
              className="input-field"
              value={filters.locationType || ''}
              onChange={(e) =>
                updateFilter('locationType', (e.target.value || undefined) as LocationType | undefined)
              }
            >
              <option value="">Sve</option>
              {Object.entries(LOCATION_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Uzrast (od – do)</label>
            <div className="flex gap-2">
              <input
                type="number"
                className="input-field"
                placeholder="Od"
                min={0}
                value={filters.ageMin ?? ''}
                onChange={(e) =>
                  updateFilter('ageMin', e.target.value ? Number(e.target.value) : undefined)
                }
              />
              <input
                type="number"
                className="input-field"
                placeholder="Do"
                min={0}
                value={filters.ageMax ?? ''}
                onChange={(e) =>
                  updateFilter('ageMax', e.target.value ? Number(e.target.value) : undefined)
                }
              />
            </div>
          </div>
          <div>
            <label className="label">Trajanje u min (od – do)</label>
            <div className="flex gap-2">
              <input
                type="number"
                className="input-field"
                placeholder="Od"
                min={0}
                value={filters.durationMin ?? ''}
                onChange={(e) =>
                  updateFilter('durationMin', e.target.value ? Number(e.target.value) : undefined)
                }
              />
              <input
                type="number"
                className="input-field"
                placeholder="Do"
                min={0}
                value={filters.durationMax ?? ''}
                onChange={(e) =>
                  updateFilter('durationMax', e.target.value ? Number(e.target.value) : undefined)
                }
              />
            </div>
          </div>
          <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setFilters({ search: '' });
                setShowFilters(false);
              }}
              className="btn btn-ghost text-[#B43E32]"
            >
              <HiX className="w-4 h-4" /> Resetuj filtere
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <CardGridSkeleton count={6} />
      ) : error ? (
        <ErrorMessage message={error} onRetry={() => loadMeetings(true)} />
      ) : meetings.length === 0 ? (
        <EmptyState
          icon="🗺️"
          title="Nema pronađenih sastanaka"
          description={
            filters.search || activeFilterCount > 0
              ? 'Pokušaj sa drugim terminom pretrage ili resetuj filtere.'
              : 'Još uvek nema objavljenih sastanaka.'
          }
          action={
            filters.search || activeFilterCount > 0
              ? { label: 'Prikaži sve sastanke', onClick: () => setFilters({ search: '' }) }
              : { label: 'Kreiraj prvi sastanak', onClick: () => navigate('/meetings/new') }
          }
        />
      ) : (
        <>
          <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-4">
            Prikazano: {meetings.length} sastanaka
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {meetings.map((meeting, idx) => (
              <Link
                key={meeting.id}
                to={`/meetings/${meeting.id}`}
                className={`card card-wood-top card-interactive p-5 flex flex-col group animate-fade-up stagger-${(idx % 6) + 1}`}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <span className="badge badge-river">
                    <span>{CATEGORY_ICONS[meeting.category] || '📋'}</span>
                    {CATEGORY_LABELS[meeting.category] || meeting.category}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-[var(--text-muted)] flex items-center gap-1">
                      <HiClock className="w-3.5 h-3.5" />
                      {formatDuration(meeting.totalDurationMinutes)}
                    </span>
                    <BookmarkButton type="meeting" id={meeting.id} compact />
                  </div>
                </div>
                <h3 className="font-display text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--forest-700)] transition-colors mb-1.5">
                  {meeting.title}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] line-clamp-2 mb-4 flex-1 leading-relaxed">
                  {meeting.shortDescription}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
                  <span>🎯 {meeting.ageMin}–{meeting.ageMax} god</span>
                  <span className="flex items-center gap-1">
                    <HiUsers className="w-3.5 h-3.5" />
                    {meeting.recommendedParticipantsMin}–{meeting.recommendedParticipantsMax}
                  </span>
                  <span className="flex items-center gap-1">
                    <HiLocationMarker className="w-3.5 h-3.5" />
                    {LOCATION_LABELS[meeting.locationType] || meeting.locationType}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
