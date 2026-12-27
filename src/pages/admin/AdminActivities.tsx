import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  getAllActivitiesForAdmin,
  updateActivity,
  deleteActivity,
  archiveActivity,
} from '../../services/activityService';
import { getAllMeetingsForAdmin } from '../../services/meetingService';
import { getAllUsers } from '../../services/userService';
import { useToast } from '../../contexts/ToastContext';
import type { Activity } from '../../types';
import { Loading, ErrorMessage } from '../../components/CommonStates';
import { STATUS_BADGE_CLASSES, STATUS_LABELS } from '../../constants/scout';
import { HiTrash, HiArchive, HiCheck, HiX, HiArrowLeft } from 'react-icons/hi';

export function AdminActivities() {
  const { toast, confirm } = useToast();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [userNames, setUserNames] = useState<Record<string, string>>({});
  const [usageMap, setUsageMap] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('ALL');

  // Rejection modal state
  const [rejectTarget, setRejectTarget] = useState<Activity | null>(null);
  const [reviewNote, setReviewNote] = useState('');

  useEffect(() => {
    loadActivities();
  }, []);

  async function loadActivities() {
    setLoading(true);
    setError(null);
    try {
      // 3 paralelna čitanja umesto O(A*M) petlje po svim podkolekcijama!
      const [acts, meets, users] = await Promise.all([
        getAllActivitiesForAdmin(),
        getAllMeetingsForAdmin(),
        getAllUsers(),
      ]);
      setActivities(acts);

      const uMap: Record<string, string> = {};
      for (const u of users) uMap[u.uid] = u.displayName || u.email;
      setUserNames(uMap);

      const countMap: Record<string, number> = {};
      for (const m of meets) {
        for (const aid of m.referencedActivityIds || []) {
          countMap[aid] = (countMap[aid] || 0) + 1;
        }
      }
      setUsageMap(countMap);
    } catch (err) {
      setError('Greška pri učitavanju aktivnosti.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handlePublish(id: string) {
    try {
      await updateActivity(id, { status: 'PUBLISHED', reviewNote: '' });
      toast.success('Aktivnost je objavljena!');
      loadActivities();
    } catch {
      toast.error('Greška pri objavljivanju.');
    }
  }

  async function handleConfirmReject() {
    if (!rejectTarget) return;
    try {
      await updateActivity(rejectTarget.id, {
        status: 'DRAFT',
        reviewNote: reviewNote.trim(),
      });
      toast.info('Aktivnost je vraćena u nacrte sa napomenom.');
      setRejectTarget(null);
      setReviewNote('');
      loadActivities();
    } catch {
      toast.error('Greška pri odbijanju.');
    }
  }

  async function handleArchive(act: Activity) {
    const ok = await confirm({
      title: 'Arhivirati aktivnost?',
      message: `Arhivirati „${act.title}”? Biće uklonjena iz javnog prikaza.`,
      confirmLabel: 'Arhiviraj',
      variant: 'amber',
    });
    if (!ok) return;
    await archiveActivity(act.id);
    toast.success('Aktivnost je arhivirana.');
    loadActivities();
  }

  async function handleDelete(act: Activity) {
    const usage = usageMap[act.id] || 0;
    if (usage > 0) {
      toast.warning(
        `Aktivnost se koristi u ${usage} sastanaka. Preporučujemo arhiviranje umesto brisanja.`
      );
      return;
    }
    const ok = await confirm({
      title: 'Trajno obrisati aktivnost?',
      message: `Ova akcija će trajno obrisati „${act.title}”.`,
      confirmLabel: 'Obriši trajno',
      variant: 'danger',
    });
    if (!ok) return;
    await deleteActivity(act.id);
    toast.success('Aktivnost je obrisana.');
    loadActivities();
  }

  const filtered = filter === 'ALL' ? activities : activities.filter((a) => a.status === filter);

  if (loading) return <Loading message="Učitavam sve aktivnosti..." />;
  if (error) return <div className="max-w-7xl mx-auto px-4 py-8"><ErrorMessage message={error} onRetry={loadActivities} /></div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <Link to="/admin" className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--forest-700)] mb-2">
            <HiArrowLeft className="w-3.5 h-3.5" /> Nazad na admin panel
          </Link>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Upravljanje aktivnostima
          </h1>
          <p className="text-sm text-[var(--text-muted)]">{activities.length} aktivnosti ukupno</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {['ALL', 'PENDING_REVIEW', 'PUBLISHED', 'DRAFT', 'ARCHIVED'].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`badge py-1.5 px-3.5 text-xs cursor-pointer transition-all ${
              filter === f
                ? 'bg-[var(--forest-700)] text-white border border-transparent'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:border-[var(--forest-500)]'
            }`}
          >
            {f === 'ALL' ? 'Sve' : STATUS_LABELS[f as Activity['status']]}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-surface-muted)] border-b border-[var(--border-subtle)]">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-[var(--text-secondary)]">Naziv</th>
                <th className="text-left px-4 py-3 font-semibold text-[var(--text-secondary)] hidden sm:table-cell">Autor</th>
                <th className="text-center px-4 py-3 font-semibold text-[var(--text-secondary)]">Status</th>
                <th className="text-center px-4 py-3 font-semibold text-[var(--text-secondary)] hidden md:table-cell">U sastancima</th>
                <th className="text-right px-4 py-3 font-semibold text-[var(--text-secondary)]">Akcije</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((act) => (
                <tr key={act.id} className="hover:bg-[var(--bg-surface-hover)]/60 transition-colors">
                  <td className="px-4 py-3">
                    <Link
                      to={`/activities/${act.id}`}
                      className="font-semibold text-[var(--text-primary)] hover:text-[var(--forest-700)]"
                    >
                      {act.title}
                    </Link>
                    <p className="text-xs text-[var(--text-muted)] truncate max-w-[240px] hidden sm:block">
                      {act.shortDescription}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)] hidden sm:table-cell text-xs">
                    {act.primaryAuthorName || userNames[act.primaryAuthorId] || act.primaryAuthorId?.slice(0, 8)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={STATUS_BADGE_CLASSES[act.status]}>
                      {STATUS_LABELS[act.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center text-xs text-[var(--text-muted)] hidden md:table-cell">
                    {usageMap[act.id] || 0}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {act.status === 'PENDING_REVIEW' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handlePublish(act.id)}
                            className="p-1.5 rounded-lg text-[var(--forest-600)] hover:bg-[var(--forest-100)]"
                            title="Odobri i objavi"
                          >
                            <HiCheck className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectTarget(act);
                              setReviewNote('');
                            }}
                            className="p-1.5 rounded-lg text-[#B43E32] hover:bg-[#FCECEB] dark:hover:bg-[#3A1D1B]"
                            title="Vrati na doradu"
                          >
                            <HiX className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => handleArchive(act)}
                        className="p-1.5 rounded-lg text-[var(--amber-600)] hover:bg-[var(--amber-100)]"
                        title="Arhiviraj"
                      >
                        <HiArchive className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(act)}
                        className="p-1.5 rounded-lg text-[#B43E32] hover:bg-[#FCECEB] dark:hover:bg-[#3A1D1B]"
                        title="Obriši"
                      >
                        <HiTrash className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <p className="text-center py-10 text-sm text-[var(--text-muted)]">
            Nema aktivnosti za prikaz.
          </p>
        )}
      </div>

      {/* Reject Note Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-[100] bg-black/55 flex items-center justify-center p-4"
          onClick={() => setRejectTarget(null)}
        >
          <div
            className="card card-wood-top w-full max-w-md p-6 animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-xl font-bold mb-1">Vrati aktivnost na doradu</h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              {rejectTarget.title}
            </p>
            <label className="label">Napomena autoru (opciono)</label>
            <textarea
              className="input-field mb-5"
              rows={3}
              placeholder="npr. Dodaj sigurnosne napomene i precizniji uzrast..."
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRejectTarget(null)} className="btn btn-secondary">
                Odustani
              </button>
              <button type="button" onClick={handleConfirmReject} className="btn btn-amber">
                Vrati u nacrte
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
