import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  getActivityById,
  archiveActivity,
  deleteActivity,
  duplicateActivity,
} from '../services/activityService';
import { getAttachments } from '../services/storageService';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import type { Activity, Attachment } from '../types';
import { DetailSkeleton, ErrorMessage } from '../components/CommonStates';
import { BookmarkButton } from '../components/BookmarkButton';
import { ShareButton } from '../components/ShareButton';
import { MaterialChecklist } from '../components/MaterialChecklist';
import { ImageLightbox } from '../components/ImageLightbox';
import {
  CATEGORY_ICONS,
  CATEGORY_LABELS,
  LOCATION_LABELS,
  PREP_LABELS,
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
  formatDuration,
} from '../constants/scout';
import {
  HiPencil,
  HiTrash,
  HiArchive,
  HiDownload,
  HiPrinter,
  HiDuplicate,
  HiArrowLeft,
  HiExclamationCircle,
} from 'react-icons/hi';

export function ActivityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { appUser, isAdmin } = useAuth();
  const { toast, confirm } = useToast();
  const [activity, setActivity] = useState<Activity | null>(null);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [lightboxAtt, setLightboxAtt] = useState<Attachment | null>(null);
  const [duplicating, setDuplicating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    loadActivity();
  }, [id]);

  async function loadActivity() {
    setLoading(true);
    setError(null);
    try {
      const data = await getActivityById(id!);
      if (!data) {
        setError('Aktivnost nije pronađena.');
        return;
      }
      setActivity(data);

      // Ušteda čitanja: preskoči attachments upit ako brojač izričito kaže 0
      if (data.attachmentCount !== 0) {
        const atts = await getAttachments('activity', id!);
        setAttachments(atts);
      } else {
        setAttachments([]);
      }
    } catch (err) {
      setError('Greška pri učitavanju aktivnosti.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const isOwner = Boolean(appUser && activity?.authorIds.includes(appUser.uid));
  const canEdit = isOwner || isAdmin;

  async function handleArchive() {
    if (!id) return;
    const ok = await confirm({
      title: 'Arhivirati aktivnost?',
      message: 'Aktivnost više neće biti vidljiva u javnoj biblioteci, ali ostaje sačuvana za administratore.',
      confirmLabel: 'Arhiviraj',
      variant: 'amber',
    });
    if (!ok) return;
    await archiveActivity(id);
    toast.success('Aktivnost je arhivirana.');
    loadActivity();
  }

  async function handleDelete() {
    if (!id) return;
    const ok = await confirm({
      title: 'Trajno obrisati aktivnost?',
      message: 'Ova radnja je nepovratna. Ako se aktivnost koristi u sastancima, preporučujemo arhiviranje.',
      confirmLabel: 'Obriši trajno',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteActivity(id);
      toast.success('Aktivnost je obrisana.');
      navigate('/activities');
    } catch {
      toast.error('Nije moguće obrisati ovu aktivnost.');
    }
  }

  async function handleDuplicate() {
    if (!activity) return;
    if (!appUser) {
      toast.info('Prijavi se da bi prilagodio aktivnost u svoje nacrte.');
      navigate('/login');
      return;
    }
    setDuplicating(true);
    try {
      const newId = await duplicateActivity(activity, appUser.uid, appUser.displayName);
      toast.success('Kopija je napravljena u tvojim nacrtima! Prilagodi je po želji.');
      navigate(`/activities/${newId}/edit`);
    } catch {
      toast.error('Greška pri kloniranju aktivnosti.');
    } finally {
      setDuplicating(false);
    }
  }

  if (loading) return <DetailSkeleton />;
  if (error || !activity) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <ErrorMessage message={error || 'Aktivnost nije pronađena.'} onRetry={loadActivity} />
      </div>
    );
  }

  const instructionLines = activity.instructions
    ? activity.instructions.split('\n').map((l) => l.trim()).filter(Boolean)
    : [];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-up">
      {/* Back */}
      <Link
        to="/activities"
        className="no-print inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--forest-700)] transition-colors"
      >
        <HiArrowLeft className="w-4 h-4" /> Nazad na aktivnosti
      </Link>

      {/* Print-only brand header */}
      <div className="print-only border-b pb-2 mb-4">
        <strong>⚜️ eVodnik — Biblioteka izviđačkih aktivnosti</strong>
      </div>

      {/* Review Note Banner (if rejected back to draft) */}
      {activity.reviewNote && canEdit && activity.status === 'DRAFT' && (
        <div className="card p-4 border-l-4 border-l-[var(--amber-500)] bg-[var(--amber-100)]/55 flex items-start gap-3">
          <HiExclamationCircle className="w-5 h-5 text-[var(--amber-600)] flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Napomena administratora za izmenu
            </p>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5">{activity.reviewNote}</p>
          </div>
        </div>
      )}

      {/* Header card */}
      <div className="card card-wood-top p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className={STATUS_BADGE_CLASSES[activity.status] || 'badge badge-gray'}>
              {STATUS_LABELS[activity.status] || activity.status}
            </span>
            <span className="badge badge-river">
              {CATEGORY_ICONS[activity.category]} {CATEGORY_LABELS[activity.category] || activity.category}
            </span>
            <span className="badge badge-wood">
              Priprema: {PREP_LABELS[activity.preparationLevel] || activity.preparationLevel}
            </span>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <BookmarkButton type="activity" id={activity.id} />
            <ShareButton title={activity.title} text={activity.shortDescription} />
            <button
              type="button"
              onClick={() => window.print()}
              className="btn btn-secondary"
              title="Odštampaj ili sačuvaj kao PDF"
            >
              <HiPrinter className="w-4 h-4" />
              <span className="hidden sm:inline">Štampaj / PDF</span>
            </button>
          </div>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] mb-3">
          {activity.title}
        </h1>
        <p className="text-base text-[var(--text-secondary)] leading-relaxed mb-6">
          {activity.shortDescription}
        </p>

        {/* Action row (Adapt / Edit / Admin) */}
        <div className="no-print flex flex-wrap gap-2 pb-6 mb-6 border-b border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={handleDuplicate}
            disabled={duplicating}
            className="btn btn-primary"
          >
            <HiDuplicate className="w-4 h-4" />
            <span>{duplicating ? 'Kopiram...' : 'Prilagodi u moje nacrte'}</span>
          </button>
          {canEdit && (
            <Link to={`/activities/${id}/edit`} className="btn btn-secondary">
              <HiPencil className="w-4 h-4" /> Izmeni
            </Link>
          )}
          {isAdmin && (
            <button type="button" onClick={handleArchive} className="btn btn-ghost text-[var(--amber-700)]">
              <HiArchive className="w-4 h-4" /> Arhiviraj
            </button>
          )}
          {(isAdmin || (isOwner && activity.status === 'DRAFT')) && (
            <button type="button" onClick={handleDelete} className="btn btn-ghost text-[#B43E32]">
              <HiTrash className="w-4 h-4" /> Obriši
            </button>
          )}
        </div>

        {/* Field Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <InfoItem icon="⏱️" label="Trajanje" value={formatDuration(activity.durationMinutes)} />
          <InfoItem icon="🎯" label="Uzrast" value={`${activity.ageMin}–${activity.ageMax} god`} />
          <InfoItem
            icon="👥"
            label="Učesnici"
            value={`${activity.recommendedParticipantsMin}–${activity.recommendedParticipantsMax}`}
          />
          <InfoItem
            icon="🌲"
            label="Lokacija"
            value={LOCATION_LABELS[activity.locationType] || activity.locationType}
          />
          <InfoItem
            icon="💰"
            label="Procena cene"
            value={activity.estimatedCost > 0 ? `${activity.estimatedCost} RSD` : 'Besplatno'}
          />
        </div>

        {/* Outcomes */}
        {activity.outcomes && activity.outcomes.length > 0 && (
          <div className="mt-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--wood-600)] mb-2">
              Vaspitni i praktični ishodi
            </h3>
            <div className="flex flex-wrap gap-2">
              {activity.outcomes.map((o) => (
                <span key={o} className="badge badge-forest">✓ {o}</span>
              ))}
            </div>
          </div>
        )}

        {/* Tags */}
        {activity.tags && activity.tags.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-1.5">
            {activity.tags.map((t) => (
              <Link
                key={t}
                to={`/activities?search=${encodeURIComponent(t)}`}
                className="text-xs bg-[var(--bg-surface-muted)] hover:bg-[var(--forest-100)] text-[var(--text-secondary)] px-2.5 py-1 rounded-full transition-colors"
              >
                #{t}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Description */}
      <div className="card p-6 sm:p-8">
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mb-3">
          Opis aktivnosti
        </h2>
        <div className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
          {activity.description}
        </div>
      </div>

      {/* Instructions */}
      {instructionLines.length > 0 && (
        <div className="card p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mb-4">
            Korak po korak uputstva
          </h2>
          <ol className="space-y-3">
            {instructionLines.map((line, i) => {
              const cleaned = line.replace(/^\d+[.)]\s*/, '');
              return (
                <li key={i} className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-7 h-7 rounded-full bg-[var(--forest-100)] text-[var(--forest-700)] font-bold text-xs flex items-center justify-center mt-0.5">
                    {i + 1}
                  </span>
                  <span className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                    {cleaned}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* Interactive Offline Material Checklist */}
      <MaterialChecklist
        entityKey={`activity-${activity.id}`}
        materials={activity.materials || []}
        title="📦 Spisak potrebnog materijala"
      />

      {/* Safety */}
      {activity.safetyNotes && (
        <div className="card p-6 sm:p-8 border-l-4 border-l-[var(--amber-500)] bg-[var(--amber-100)]/45">
          <h2 className="font-display text-xl font-bold text-[var(--amber-700)] mb-2">
            ⚠️ Sigurnosne napomene
          </h2>
          <p className="text-sm sm:text-base text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
            {activity.safetyNotes}
          </p>
        </div>
      )}

      {/* Attachments */}
      {attachments.length > 0 && (
        <div className="card p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mb-4">
            📎 Prilozi i materijali
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {attachments.map((att) => {
              const isImg = att.contentType.includes('image');
              if (isImg) {
                return (
                  <button
                    key={att.id}
                    type="button"
                    onClick={() => setLightboxAtt(att)}
                    className="flex items-center gap-3 p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 hover:border-[var(--forest-500)] text-left transition-all"
                  >
                    <img
                      src={att.dataUrl}
                      alt={att.name}
                      className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {att.name}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {(att.size / 1024).toFixed(0)} KB • Klikni za uvećanje
                      </p>
                    </div>
                  </button>
                );
              }
              return (
                <a
                  key={att.id}
                  href={att.dataUrl}
                  download={att.name}
                  className="flex items-center gap-3 p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 hover:border-[var(--forest-500)] transition-all"
                >
                  <span className="text-2xl">{att.contentType.includes('pdf') ? '📄' : '📎'}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {att.name}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {(att.size / 1024).toFixed(0)} KB
                    </p>
                  </div>
                  <HiDownload className="w-4 h-4 text-[var(--text-muted)]" />
                </a>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer Meta */}
      <div className="text-xs text-[var(--text-muted)] text-center pt-2">
        {activity.primaryAuthorName ? `Autor: ${activity.primaryAuthorName} • ` : ''}
        Poslednja izmena: {new Date(activity.updatedAt).toLocaleDateString('sr-RS')}
      </div>

      <ImageLightbox attachment={lightboxAtt} onClose={() => setLightboxAtt(null)} />
    </div>
  );
}

function InfoItem({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="text-center p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
      <span className="text-xl">{icon}</span>
      <p className="text-[11px] font-medium text-[var(--text-muted)] mt-1">{label}</p>
      <p className="text-sm font-bold text-[var(--text-primary)] mt-0.5">{value}</p>
    </div>
  );
}
