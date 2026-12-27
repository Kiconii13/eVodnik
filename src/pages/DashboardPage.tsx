import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { getMyActivities, deleteActivity } from '../services/activityService';
import { getMyMeetings, deleteMeeting } from '../services/meetingService';
import { updateUserProfile } from '../services/userService';
import type { Activity, Meeting } from '../types';
import { Loading, EmptyState } from '../components/CommonStates';
import { STATUS_BADGE_CLASSES, STATUS_LABELS, formatDuration } from '../constants/scout';
import { HiPlus, HiPencil, HiTrash, HiCheck, HiX, HiBookmark } from 'react-icons/hi';

export function DashboardPage() {
  const { appUser, updateLocalUser } = useAuth();
  const { toast, confirm } = useToast();
  const navigate = useNavigate();

  const [activities, setActivities] = useState<Activity[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Profile edit
  const [editingProfile, setEditingProfile] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [troopName, setTroopName] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!appUser) return;
    setDisplayName(appUser.displayName || '');
    setTroopName(appUser.troopName || '');
    loadData();
  }, [appUser?.uid]);

  async function loadData() {
    setLoading(true);
    try {
      const [acts, meets] = await Promise.all([
        getMyActivities(appUser!.uid),
        getMyMeetings(appUser!.uid),
      ]);
      setActivities(acts);
      setMeetings(meets);
    } catch (err) {
      console.error(err);
      toast.error('Nije moguće učitati tvoj sadržaj.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveProfile() {
    if (!appUser || !displayName.trim()) return;
    setSavingProfile(true);
    try {
      await updateUserProfile(appUser.uid, {
        displayName: displayName.trim(),
        troopName: troopName.trim(),
      });
      updateLocalUser({ displayName: displayName.trim(), troopName: troopName.trim() });
      setEditingProfile(false);
      toast.success('Profil je uspešno ažuriran.');
    } catch {
      toast.error('Greška pri čuvanju profila.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleDeleteActivity(act: Activity) {
    const ok = await confirm({
      title: 'Obrisati nacrt aktivnosti?',
      message: `Da li želiš trajno da obrišeš „${act.title}”?`,
      confirmLabel: 'Obriši',
      variant: 'danger',
    });
    if (!ok) return;
    await deleteActivity(act.id);
    setActivities((prev) => prev.filter((a) => a.id !== act.id));
    toast.success('Nacrt aktivnosti je obrisan.');
  }

  async function handleDeleteMeeting(m: Meeting) {
    const ok = await confirm({
      title: 'Obrisati nacrt sastanka?',
      message: `Da li želiš trajno da obrišeš „${m.title}”?`,
      confirmLabel: 'Obriši',
      variant: 'danger',
    });
    if (!ok) return;
    await deleteMeeting(m.id);
    setMeetings((prev) => prev.filter((x) => x.id !== m.id));
    toast.success('Nacrt sastanka je obrisan.');
  }

  if (loading) return <Loading message="Otvaram tvoj dnevnik..." />;

  const savedCount =
    (appUser?.savedActivityIds?.length || 0) + (appUser?.savedMeetingIds?.length || 0);
  const publishedCount =
    activities.filter((a) => a.status === 'PUBLISHED').length +
    meetings.filter((m) => m.status === 'PUBLISHED').length;

  const filteredActivities =
    statusFilter === 'ALL' ? activities : activities.filter((a) => a.status === statusFilter);
  const filteredMeetings =
    statusFilter === 'ALL' ? meetings : meetings.filter((m) => m.status === statusFilter);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-up">
      {/* Profile card */}
      <div className="card card-wood-top p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          {appUser?.photoURL ? (
            <img
              src={appUser.photoURL}
              alt=""
              className="w-18 h-18 rounded-2xl object-cover ring-2 ring-[var(--wood-300)]"
            />
          ) : (
            <div className="w-18 h-18 rounded-2xl bg-[var(--forest-100)] text-[var(--forest-700)] flex items-center justify-center text-3xl">
              🧭
            </div>
          )}

          {!editingProfile ? (
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                  {appUser?.displayName}
                </h1>
                {appUser?.role === 'admin' && <span className="badge badge-amber">Administrator</span>}
              </div>
              <p className="text-sm text-[var(--text-muted)]">{appUser?.email}</p>
              {appUser?.troopName && (
                <p className="text-sm font-medium text-[var(--wood-700)] mt-1">
                  ⚜️ {appUser.troopName}
                </p>
              )}
            </div>
          ) : (
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="label text-xs">Ime i prezime / nadimak</label>
                <input
                  type="text"
                  className="input-field py-2 text-sm"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={120}
                />
              </div>
              <div>
                <label className="label text-xs">Odred izviđača / jedinica</label>
                <input
                  type="text"
                  className="input-field py-2 text-sm"
                  placeholder="npr. OI „Nadel” Starčevo"
                  value={troopName}
                  onChange={(e) => setTroopName(e.target.value)}
                  maxLength={150}
                />
              </div>
            </div>
          )}

          <div className="flex gap-2">
            {!editingProfile ? (
              <button
                type="button"
                onClick={() => setEditingProfile(true)}
                className="btn btn-secondary text-sm"
              >
                <HiPencil className="w-4 h-4" /> Uredi profil
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={savingProfile}
                  onClick={handleSaveProfile}
                  className="btn btn-primary text-sm"
                >
                  <HiCheck className="w-4 h-4" /> Sačuvaj
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProfile(false);
                    setDisplayName(appUser?.displayName || '');
                    setTroopName(appUser?.troopName || '');
                  }}
                  className="btn btn-ghost text-sm"
                >
                  <HiX className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-[var(--border-subtle)]">
          <div className="p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
            <p className="text-2xl font-display font-bold text-[var(--forest-700)]">{activities.length}</p>
            <p className="text-xs text-[var(--text-muted)]">Moje aktivnosti</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
            <p className="text-2xl font-display font-bold text-[#20525C] dark:text-[#88C5D2]">
              {meetings.length}
            </p>
            <p className="text-xs text-[var(--text-muted)]">Moji sastanci</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
            <p className="text-2xl font-display font-bold text-[var(--wood-700)]">{publishedCount}</p>
            <p className="text-xs text-[var(--text-muted)]">Objavljeno</p>
          </div>
          <Link
            to="/saved"
            className="p-3.5 rounded-xl bg-[var(--amber-100)]/60 border border-[var(--amber-200)] hover:border-[var(--amber-500)] transition-colors"
          >
            <p className="text-2xl font-display font-bold text-[var(--amber-700)] flex items-center gap-1.5">
              <HiBookmark className="w-5 h-5" /> {savedCount}
            </p>
            <p className="text-xs text-[var(--amber-700)]">Sačuvani sadržaj →</p>
          </Link>
        </div>
      </div>

      {/* Status filter pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'ALL', label: 'Sve' },
          { key: 'DRAFT', label: 'Nacrti' },
          { key: 'PENDING_REVIEW', label: 'Na pregledu' },
          { key: 'PUBLISHED', label: 'Objavljeno' },
          { key: 'ARCHIVED', label: 'Arhivirano' },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setStatusFilter(f.key)}
            className={`badge py-1.5 px-3.5 text-xs cursor-pointer transition-all ${
              statusFilter === f.key
                ? 'bg-[var(--forest-700)] text-white border border-transparent'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:border-[var(--forest-500)]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* My Activities */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Moje aktivnosti ({filteredActivities.length})
          </h2>
          <Link to="/activities/new" className="btn btn-primary text-sm">
            <HiPlus className="w-4 h-4" /> Nova
          </Link>
        </div>
        {filteredActivities.length === 0 ? (
          <EmptyState
            icon="🌿"
            title={statusFilter === 'ALL' ? 'Nemaš još nijednu aktivnost' : 'Nema aktivnosti sa ovim statusom'}
            action={
              statusFilter === 'ALL'
                ? { label: 'Kreiraj aktivnost', onClick: () => navigate('/activities/new') }
                : undefined
            }
          />
        ) : (
          <div className="space-y-3">
            {filteredActivities.map((a) => (
              <div
                key={a.id}
                className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[var(--forest-500)]"
              >
                <Link to={`/activities/${a.id}`} className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-0.5">
                    <h3 className="font-semibold text-[var(--text-primary)] hover:text-[var(--forest-700)]">
                      {a.title}
                    </h3>
                    <span className={STATUS_BADGE_CLASSES[a.status]}>
                      {STATUS_LABELS[a.status]}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--text-muted)] line-clamp-1">{a.shortDescription}</p>
                  {a.reviewNote && a.status === 'DRAFT' && (
                    <p className="text-xs text-[var(--amber-700)] mt-1">
                      💬 Napomena admina: {a.reviewNote}
                    </p>
                  )}
                </Link>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <Link to={`/activities/${a.id}/edit`} className="btn btn-secondary py-1.5 px-3 text-xs">
                    <HiPencil className="w-3.5 h-3.5" /> Izmeni
                  </Link>
                  {a.status === 'DRAFT' && (
                    <button
                      type="button"
                      onClick={() => handleDeleteActivity(a)}
                      className="btn btn-ghost py-1.5 px-2.5 text-[#B43E32]"
                      title="Obriši nacrt"
                    >
                      <HiTrash className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* My Meetings */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Moji sastanci ({filteredMeetings.length})
          </h2>
          <Link to="/meetings/new" className="btn btn-primary text-sm">
            <HiPlus className="w-4 h-4" /> Novi
          </Link>
        </div>
        {filteredMeetings.length === 0 ? (
          <EmptyState
            icon="🗺️"
            title={statusFilter === 'ALL' ? 'Nemaš još nijedan sastanak' : 'Nema sastanaka sa ovim statusom'}
            action={
              statusFilter === 'ALL'
                ? { label: 'Kreiraj sastanak', onClick: () => navigate('/meetings/new') }
                : undefined
            }
          />
        ) : (
          <div className="space-y-3">
            {filteredMeetings.map((m) => (
              <div
                key={m.id}
                className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[var(--forest-500)]"
              >
                <Link to={`/meetings/${m.id}`} className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-0.5">
                    <h3 className="font-semibold text-[var(--text-primary)] hover:text-[var(--forest-700)]">
                      {m.title}
                    </h3>
                    <span className={STATUS_BADGE_CLASSES[m.status]}>
                      {STATUS_LABELS[m.status]}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {formatDuration(m.totalDurationMinutes)}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--text-muted)] line-clamp-1">{m.shortDescription}</p>
                  {m.reviewNote && m.status === 'DRAFT' && (
                    <p className="text-xs text-[var(--amber-700)] mt-1">
                      💬 Napomena admina: {m.reviewNote}
                    </p>
                  )}
                </Link>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <Link to={`/meetings/${m.id}/edit`} className="btn btn-secondary py-1.5 px-3 text-xs">
                    <HiPencil className="w-3.5 h-3.5" /> Izmeni
                  </Link>
                  {m.status === 'DRAFT' && (
                    <button
                      type="button"
                      onClick={() => handleDeleteMeeting(m)}
                      className="btn btn-ghost py-1.5 px-2.5 text-[#B43E32]"
                      title="Obriši nacrt"
                    >
                      <HiTrash className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
