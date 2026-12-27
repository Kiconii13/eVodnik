import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAllMeetingsForAdmin, updateMeeting, deleteMeeting } from '../../services/meetingService';
import { getAllUsers } from '../../services/userService';
import { useToast } from '../../contexts/ToastContext';
import type { Meeting } from '../../types';
import { Loading, ErrorMessage } from '../../components/CommonStates';
import { STATUS_BADGE_CLASSES, STATUS_LABELS, formatDuration } from '../../constants/scout';
import { HiTrash, HiArchive, HiCheck, HiX, HiArrowLeft } from 'react-icons/hi';

export function AdminMeetings() {
  const { toast, confirm } = useToast();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [userNames, setUserNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('ALL');

  const [rejectTarget, setRejectTarget] = useState<Meeting | null>(null);
  const [reviewNote, setReviewNote] = useState('');

  useEffect(() => {
    loadMeetings();
  }, []);

  async function loadMeetings() {
    setLoading(true);
    setError(null);
    try {
      const [data, users] = await Promise.all([getAllMeetingsForAdmin(), getAllUsers()]);
      setMeetings(data);
      const map: Record<string, string> = {};
      for (const u of users) map[u.uid] = u.displayName || u.email;
      setUserNames(map);
    } catch (err) {
      setError('Greška pri učitavanju sastanaka.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handlePublish(m: Meeting) {
    try {
      await updateMeeting(m.id, {
        status: 'PUBLISHED',
        visibility: m.visibility || 'PUBLIC',
        reviewNote: '',
      });
      toast.success('Sastanak je objavljen!');
      loadMeetings();
    } catch {
      toast.error('Greška pri objavljivanju.');
    }
  }

  async function handleConfirmReject() {
    if (!rejectTarget) return;
    try {
      await updateMeeting(rejectTarget.id, {
        status: 'DRAFT',
        reviewNote: reviewNote.trim(),
      });
      toast.info('Sastanak je vraćen u nacrte.');
      setRejectTarget(null);
      setReviewNote('');
      loadMeetings();
    } catch {
      toast.error('Greška pri odbijanju.');
    }
  }

  async function handleArchive(m: Meeting) {
    const ok = await confirm({
      title: 'Arhivirati sastanak?',
      message: `Arhivirati „${m.title}”?`,
      confirmLabel: 'Arhiviraj',
      variant: 'amber',
    });
    if (!ok) return;
    await updateMeeting(m.id, { status: 'ARCHIVED' });
    toast.success('Sastanak je arhiviran.');
    loadMeetings();
  }

  async function handleDelete(m: Meeting) {
    const ok = await confirm({
      title: 'Trajno obrisati sastanak?',
      message: `Biće obrisan „${m.title}” i sve njegove stavke.`,
      confirmLabel: 'Obriši trajno',
      variant: 'danger',
    });
    if (!ok) return;
    await deleteMeeting(m.id);
    toast.success('Sastanak je obrisan.');
    loadMeetings();
  }

  const filtered = filter === 'ALL' ? meetings : meetings.filter((m) => m.status === filter);

  if (loading) return <Loading message="Učitavam sve sastanke..." />;
  if (error) return <div className="max-w-7xl mx-auto px-4 py-8"><ErrorMessage message={error} onRetry={loadMeetings} /></div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-up">
      <div className="mb-6">
        <Link to="/admin" className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--forest-700)] mb-2">
          <HiArrowLeft className="w-3.5 h-3.5" /> Nazad na admin panel
        </Link>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Upravljanje sastancima
        </h1>
        <p className="text-sm text-[var(--text-muted)]">{meetings.length} sastanaka ukupno</p>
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
            {f === 'ALL' ? 'Sve' : STATUS_LABELS[f as Meeting['status']]}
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
                <th className="text-center px-4 py-3 font-semibold text-[var(--text-secondary)] hidden md:table-cell">Trajanje</th>
                <th className="text-right px-4 py-3 font-semibold text-[var(--text-secondary)]">Akcije</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((m) => (
                <tr key={m.id} className="hover:bg-[var(--bg-surface-hover)]/60 transition-colors">
                  <td className="px-4 py-3">
                    <Link
                      to={`/meetings/${m.id}`}
                      className="font-semibold text-[var(--text-primary)] hover:text-[var(--forest-700)]"
                    >
                      {m.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)] hidden sm:table-cell text-xs">
                    {m.primaryAuthorName || userNames[m.primaryAuthorId] || m.primaryAuthorId?.slice(0, 8)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={STATUS_BADGE_CLASSES[m.status]}>
                      {STATUS_LABELS[m.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center text-xs text-[var(--text-muted)] hidden md:table-cell">
                    {formatDuration(m.totalDurationMinutes)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {m.status === 'PENDING_REVIEW' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handlePublish(m)}
                            className="p-1.5 rounded-lg text-[var(--forest-600)] hover:bg-[var(--forest-100)]"
                            title="Odobri i objavi"
                          >
                            <HiCheck className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectTarget(m);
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
                        onClick={() => handleArchive(m)}
                        className="p-1.5 rounded-lg text-[var(--amber-600)] hover:bg-[var(--amber-100)]"
                        title="Arhiviraj"
                      >
                        <HiArchive className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(m)}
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
            Nema sastanaka za prikaz.
          </p>
        )}
      </div>

      {rejectTarget && (
        <div
          className="fixed inset-0 z-[100] bg-black/55 flex items-center justify-center p-4"
          onClick={() => setRejectTarget(null)}
        >
          <div
            className="card card-wood-top w-full max-w-md p-6 animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-xl font-bold mb-1">Vrati sastanak na doradu</h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">{rejectTarget.title}</p>
            <label className="label">Napomena autoru (opciono)</label>
            <textarea
              className="input-field mb-5"
              rows={3}
              placeholder="npr. Dodaj opis ciljeva i proverite satnicu..."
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
