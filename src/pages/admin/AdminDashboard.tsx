import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAllActivitiesForAdmin } from '../../services/activityService';
import { getAllMeetingsForAdmin } from '../../services/meetingService';
import { getAllUsers } from '../../services/userService';
import type { Activity, Meeting, AppUser } from '../../types';
import { Loading } from '../../components/CommonStates';

export function AdminDashboard() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [acts, meets, usrs] = await Promise.all([
          getAllActivitiesForAdmin(),
          getAllMeetingsForAdmin(),
          getAllUsers(),
        ]);
        setActivities(acts);
        setMeetings(meets);
        setUsers(usrs);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <Loading message="Učitavam admin pregled..." />;

  const draftActs = activities.filter((a) => a.status === 'DRAFT').length;
  const pendingActs = activities.filter((a) => a.status === 'PENDING_REVIEW').length;
  const publishedActs = activities.filter((a) => a.status === 'PUBLISHED').length;
  const draftMeets = meetings.filter((m) => m.status === 'DRAFT').length;
  const pendingMeets = meetings.filter((m) => m.status === 'PENDING_REVIEW').length;
  const publishedMeets = meetings.filter((m) => m.status === 'PUBLISHED').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-up">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--amber-600)]">
          Upravljanje sistemom
        </span>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)] mt-1">
          Admin panel
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Moderacija sadržaja, odobravanje objava i pregled korisnika.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <StatCard label="Registrovani korisnici" value={users.length} accent="text-[var(--wood-700)]" />
        <StatCard label="Ukupno aktivnosti" value={activities.length} accent="text-[var(--forest-700)]" />
        <StatCard label="Ukupno sastanaka" value={meetings.length} accent="text-[#20525C] dark:text-[#88C5D2]" />
        <StatCard label="Čeka odobrenje" value={pendingActs + pendingMeets} accent="text-[var(--amber-600)]" />
      </div>

      {(pendingActs > 0 || pendingMeets > 0) && (
        <div className="card p-5 mb-8 border-l-4 border-l-[var(--amber-500)] bg-[var(--amber-100)]/55 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--amber-700)]">
              ⏳ Sadržaj čeka na pregled
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              {pendingActs} aktivnosti i {pendingMeets} sastanaka čeka tvoju odluku.
            </p>
          </div>
          <div className="flex gap-2">
            {pendingActs > 0 && (
              <Link to="/admin/activities" className="btn btn-amber text-xs py-2 px-4">
                Pregledaj aktivnosti
              </Link>
            )}
            {pendingMeets > 0 && (
              <Link to="/admin/meetings" className="btn btn-secondary text-xs py-2 px-4">
                Pregledaj sastanke
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Link to="/admin/activities" className="card card-wood-top card-interactive p-6 group">
          <h3 className="font-display text-xl font-bold text-[var(--text-primary)] group-hover:text-[var(--forest-700)] mb-3">
            🌿 Aktivnosti
          </h3>
          <div className="text-sm text-[var(--text-secondary)] space-y-1.5">
            <div className="flex justify-between"><span>Objavljeno:</span><strong className="text-[var(--forest-700)]">{publishedActs}</strong></div>
            <div className="flex justify-between"><span>Na pregledu:</span><strong className="text-[var(--amber-600)]">{pendingActs}</strong></div>
            <div className="flex justify-between"><span>Nacrti:</span><strong>{draftActs}</strong></div>
          </div>
        </Link>
        <Link to="/admin/meetings" className="card card-wood-top card-interactive p-6 group">
          <h3 className="font-display text-xl font-bold text-[var(--text-primary)] group-hover:text-[var(--forest-700)] mb-3">
            🗺️ Sastanci
          </h3>
          <div className="text-sm text-[var(--text-secondary)] space-y-1.5">
            <div className="flex justify-between"><span>Objavljeno:</span><strong className="text-[var(--forest-700)]">{publishedMeets}</strong></div>
            <div className="flex justify-between"><span>Na pregledu:</span><strong className="text-[var(--amber-600)]">{pendingMeets}</strong></div>
            <div className="flex justify-between"><span>Nacrti:</span><strong>{draftMeets}</strong></div>
          </div>
        </Link>
        <Link to="/admin/users" className="card card-wood-top card-interactive p-6 group">
          <h3 className="font-display text-xl font-bold text-[var(--text-primary)] group-hover:text-[var(--forest-700)] mb-3">
            👥 Korisnici
          </h3>
          <div className="text-sm text-[var(--text-secondary)] space-y-1.5">
            <div className="flex justify-between"><span>Ukupno naloga:</span><strong>{users.length}</strong></div>
            <div className="flex justify-between"><span>Administratori:</span><strong className="text-[var(--amber-600)]">{users.filter((u) => u.role === 'admin').length}</strong></div>
          </div>
        </Link>
      </div>
    </div>
  );
}

function StatCard({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <div className="card p-5">
      <p className={`font-display text-3xl font-bold ${accent}`}>{value}</p>
      <p className="text-xs font-medium text-[var(--text-muted)] mt-1">{label}</p>
    </div>
  );
}
