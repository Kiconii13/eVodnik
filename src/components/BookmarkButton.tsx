import { useNavigate } from 'react-router-dom';
import { HiBookmark, HiOutlineBookmark } from 'react-icons/hi';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useState } from 'react';

interface BookmarkButtonProps {
  type: 'activity' | 'meeting';
  id: string;
  compact?: boolean;
  className?: string;
}

export function BookmarkButton({ type, id, compact = false, className = '' }: BookmarkButtonProps) {
  const { appUser, toggleSavedActivity, toggleSavedMeeting } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const isSaved =
    type === 'activity'
      ? Boolean(appUser?.savedActivityIds?.includes(id))
      : Boolean(appUser?.savedMeetingIds?.includes(id));

  async function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (!appUser) {
      toast.info('Prijavi se da bi sačuvao aktivnosti i sastanke.');
      navigate('/login');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const saved = type === 'activity' ? await toggleSavedActivity(id) : await toggleSavedMeeting(id);
      toast.success(
        saved
          ? type === 'activity'
            ? 'Aktivnost je sačuvana u tvoje favorite.'
            : 'Sastanak je sačuvan u tvoje favorite.'
          : 'Uklonjeno iz sačuvanih.'
      );
    } catch {
      toast.error('Nije uspelo čuvanje. Pokušaj ponovo.');
    } finally {
      setBusy(false);
    }
  }

  if (compact) {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        title={isSaved ? 'Ukloni iz sačuvanih' : 'Sačuvaj'}
        aria-label={isSaved ? 'Ukloni iz sačuvanih' : 'Sačuvaj'}
        className={`no-print p-1.5 rounded-lg transition-all ${
          isSaved
            ? 'text-[var(--amber-600)] bg-[var(--amber-100)] hover:opacity-90'
            : 'text-[var(--text-muted)] hover:text-[var(--amber-600)] hover:bg-[var(--bg-surface-muted)]'
        } ${className}`}
      >
        {isSaved ? <HiBookmark className="w-4 h-4" /> : <HiOutlineBookmark className="w-4 h-4" />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className={`no-print btn ${
        isSaved
          ? 'bg-[var(--amber-100)] text-[var(--amber-700)] border border-[var(--amber-200)]'
          : 'btn-secondary'
      } ${className}`}
    >
      {isSaved ? <HiBookmark className="w-4 h-4" /> : <HiOutlineBookmark className="w-4 h-4" />}
      <span>{isSaved ? 'Sačuvano' : 'Sačuvaj'}</span>
    </button>
  );
}
