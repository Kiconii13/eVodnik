import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getAllPublishedActivitiesCached } from '../services/activityService';
import { getAllPublishedMeetingsCached } from '../services/meetingService';
import type { Activity, Meeting } from '../types';
import { CardGridSkeleton } from '../components/CommonStates';
import { ForestSilhouette } from '../components/NaturalMotifs';
import { BookmarkButton } from '../components/BookmarkButton';
import {
  CATEGORY_ICONS,
  CATEGORY_LABELS,
  LOCATION_LABELS,
  SCOUT_AGE_GROUPS,
  SCOUT_JOURNEY_STEPS,
  formatDuration,
} from '../constants/scout';
import { HiSearch, HiPlus, HiArrowRight, HiClock, HiUsers, HiLocationMarker } from 'react-icons/hi';

export function HomePage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [latestActivities, setLatestActivities] = useState<Activity[]>([]);
  const [latestMeetings, setLatestMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [acts, meets] = await Promise.all([
          getAllPublishedActivitiesCached(),
          getAllPublishedMeetingsCached(),
        ]);
        if (!active) return;
        setLatestActivities(acts.slice(0, 6));
        setLatestMeetings(meets.slice(0, 6));
      } catch {
        // Ako baza još nema podatke ili pravila nisu deploy-ovana, prikazujemo prazna stanja
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  function handleSearchSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/activities?search=${encodeURIComponent(q)}` : '/activities');
  }

  return (
    <div className="w-full">
      {/* Immersive Forest & Topographic Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#143020] via-[#1E462F] to-[#2B3A23] text-[#F7F1E5]">
        <div className="absolute inset-0 bg-topo opacity-90 pointer-events-none" />
        {/* Warm campfire ambient glow */}
        <div
          className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#E07A22]/20 blur-3xl animate-ember-glow pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute bottom-8 -left-20 w-72 h-72 rounded-full bg-[#40916C]/25 blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 sm:pt-20 sm:pb-28">
          <div className="max-w-3xl animate-fade-up">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#E5C68C]/30 text-[#F4D9A2] text-xs font-semibold tracking-wide mb-5 backdrop-blur-xs">
              <span>⚜️</span> Šumski terenski dnevnik za izviđačke vođe
            </span>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08] mb-5 text-balance">
              Pripremi nezaboravan sastanak — pod šatorom ili u klubu.
            </h1>
            <p className="text-base sm:text-lg text-[#D8E2D7] mb-8 max-w-2xl leading-relaxed">
              Pronađi proverene izviđačke aktivnosti, složi ceo sastanak sa automatskim spiskom materijala,
              sprovedi ga uživo uz tajmer i podeli sa vodom ili odredom.
            </p>

            {/* Controlled Search Bar */}
            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5 max-w-xl">
              <div className="relative flex-1">
                <HiSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Pretraži čvorove, šifre, igre u prirodi..."
                  className="w-full pl-11 pr-4 py-3.5 rounded-xl text-[#221C15] bg-[#FFFDF8] shadow-lg border border-[#DCCBB4] focus:outline-none focus:ring-2 focus:ring-[#E07A22] text-sm"
                />
              </div>
              <button type="submit" className="btn btn-amber px-6 py-3.5 rounded-xl font-semibold">
                Pretraži
              </button>
            </form>

            {/* Scout Age-Group Quick Pills */}
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[#C5D2C4] mr-1">Brzi izbor uzrasta:</span>
              {SCOUT_AGE_GROUPS.map((g) => (
                <Link
                  key={g.id}
                  to={`/activities?ageMin=${g.ageMin}&ageMax=${g.ageMax}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/20 border border-white/15 text-[#F7F1E5] transition-all hover:-translate-y-0.5"
                >
                  <span>{g.icon}</span>
                  <span>{g.shortLabel}</span>
                  <span className="opacity-70">{g.range}</span>
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 mt-8">
              <Link
                to="/activities"
                className="btn bg-white/12 text-white hover:bg-white/22 border border-white/25 rounded-xl px-5 py-2.5"
              >
                Pregledaj biblioteku <HiArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/meetings/new"
                className="btn bg-[#FFFDF8] text-[#1D3F2A] hover:bg-[#F3EBDD] rounded-xl px-5 py-2.5 shadow-md"
              >
                <HiPlus className="w-4 h-4" /> Sastavi sastanak
              </Link>
            </div>
          </div>
        </div>

        {/* Layered pine treeline divider */}
        <ForestSilhouette
          className="absolute bottom-0 left-0 right-0 w-full h-12 sm:h-20"
          fillColor="var(--bg-canvas)"
          backColor="rgba(15, 33, 23, 0.45)"
        />
      </section>

      {/* 6-Step Scout Workflow Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {SCOUT_JOURNEY_STEPS.map((item, idx) => (
            <div
              key={item.step}
              className={`card p-4 animate-fade-up stagger-${idx + 1} flex flex-col gap-1.5 border-[var(--border-subtle)] hover:border-[var(--wood-500)]`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xl">{item.icon}</span>
                <span className="text-[11px] font-bold tracking-wider text-[var(--wood-500)]">
                  {item.step}
                </span>
              </div>
              <h3 className="font-semibold text-sm text-[var(--text-primary)]">{item.title}</h3>
              <p className="text-xs text-[var(--text-muted)] leading-snug">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Latest Activities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-7">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--wood-600)]">
              Iz terenske baze
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1">
              Najnovije aktivnosti
            </h2>
          </div>
          <Link to="/activities" className="btn btn-ghost text-[var(--forest-700)] text-sm">
            Sve aktivnosti <HiArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <CardGridSkeleton count={3} />
        ) : latestActivities.length === 0 ? (
          <div className="card text-center py-14 px-6 border-dashed border-[var(--border-strong)]">
            <span className="text-5xl inline-block animate-leaf-sway">🌲</span>
            <h3 className="font-display text-xl font-bold mt-3 text-[var(--text-primary)]">
              Šuma čeka prvu aktivnost
            </h3>
            <p className="mt-1.5 text-sm text-[var(--text-muted)] max-w-md mx-auto">
              Još uvek nema objavljenih aktivnosti. Podeli svoju omiljenu igru ili veštinu sa drugim vođama!
            </p>
            <Link to="/activities/new" className="btn btn-primary mt-5">
              <HiPlus className="w-4 h-4" /> Kreiraj prvu aktivnost
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {latestActivities.map((activity, idx) => (
              <Link
                key={activity.id}
                to={`/activities/${activity.id}`}
                className={`card card-wood-top card-interactive p-5 flex flex-col group animate-fade-up stagger-${(idx % 6) + 1}`}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <span className="badge badge-forest">
                    <span>{CATEGORY_ICONS[activity.category] || '🌿'}</span>
                    {CATEGORY_LABELS[activity.category] || activity.category}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-[var(--text-muted)] flex items-center gap-1">
                      <HiClock className="w-3.5 h-3.5" />
                      {formatDuration(activity.durationMinutes)}
                    </span>
                    <BookmarkButton type="activity" id={activity.id} compact />
                  </div>
                </div>
                <h3 className="font-display text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--forest-700)] transition-colors mb-1.5 line-clamp-1">
                  {activity.title}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] line-clamp-2 mb-4 flex-1 leading-relaxed">
                  {activity.shortDescription}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
                  <span>🎯 {activity.ageMin}–{activity.ageMax} god</span>
                  <span className="flex items-center gap-1">
                    <HiUsers className="w-3.5 h-3.5" />
                    {activity.recommendedParticipantsMin}–{activity.recommendedParticipantsMax}
                  </span>
                  <span className="flex items-center gap-1">
                    <HiLocationMarker className="w-3.5 h-3.5" />
                    {LOCATION_LABELS[activity.locationType] || activity.locationType}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Latest Meetings — Full-bleed muted woodland band (fixes overflow bug) */}
      <section className="w-full bg-[var(--bg-surface-muted)]/60 border-y border-[var(--border-subtle)] py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-7">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--wood-600)]">
                Spremno za teren
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1">
                Najnoviji sastanci
              </h2>
            </div>
            <Link to="/meetings" className="btn btn-ghost text-[var(--forest-700)] text-sm">
              Svi sastanci <HiArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <CardGridSkeleton count={3} />
          ) : latestMeetings.length === 0 ? (
            <div className="card text-center py-14 px-6 border-dashed border-[var(--border-strong)]">
              <span className="text-5xl">🗺️</span>
              <h3 className="font-display text-xl font-bold mt-3 text-[var(--text-primary)]">
                Još uvek nema objavljenih sastanaka
              </h3>
              <p className="mt-1.5 text-sm text-[var(--text-muted)] max-w-md mx-auto">
                Sastavi prvi kompletan plan sastanka sa tajmerom i spiskom materijala.
              </p>
              <Link to="/meetings/new" className="btn btn-primary mt-5">
                <HiPlus className="w-4 h-4" /> Kreiraj prvi sastanak
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {latestMeetings.map((meeting, idx) => (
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
                  <h3 className="font-display text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--forest-700)] transition-colors mb-1.5 line-clamp-1">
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
                    <span>{LOCATION_LABELS[meeting.locationType] || meeting.locationType}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Campfire Call-To-Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#3A281A] via-[#2B2017] to-[#1A3324] text-[#F7F1E5] p-8 sm:p-12 shadow-xl">
          <div className="absolute inset-0 bg-topo opacity-50 pointer-events-none" />
          <div
            className="absolute -bottom-16 right-8 w-64 h-64 rounded-full bg-[#E07A22]/25 blur-3xl animate-ember-glow pointer-events-none"
            aria-hidden="true"
          />
          <div className="relative max-w-2xl mx-auto text-center">
            <span className="text-4xl inline-block mb-3">🔥</span>
            <h3 className="font-display text-2xl sm:text-4xl font-bold mb-3">
              Imaš proverenu igru ili plan sastanka?
            </h3>
            <p className="text-[#E0D6C4] mb-7 text-sm sm:text-base leading-relaxed">
              Podeli svoje iskustvo sa logora i vodnih sastanaka. Svaka aktivnost pomaže drugim vođama širom zajednice — potpuno besplatno.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/activities/new" className="btn btn-amber px-6 py-3">
                <HiPlus className="w-4 h-4" /> Nova aktivnost
              </Link>
              <Link
                to="/meetings/new"
                className="btn bg-white/12 hover:bg-white/22 text-white border border-white/25 px-6 py-3"
              >
                <HiPlus className="w-4 h-4" /> Novi sastanak
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
