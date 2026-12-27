import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  getMeetingById,
  getMeetingItems,
  aggregateMeetingMaterials,
  duplicateMeeting,
  deleteMeeting,
} from '../services/meetingService';
import { getAttachments } from '../services/storageService';
import { getActivityById } from '../services/activityService';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import type { Meeting, MeetingItem, Attachment, Activity, Material } from '../types';
import { DetailSkeleton, ErrorMessage } from '../components/CommonStates';
import { BookmarkButton } from '../components/BookmarkButton';
import { ShareButton } from '../components/ShareButton';
import { MaterialChecklist } from '../components/MaterialChecklist';
import { ImageLightbox } from '../components/ImageLightbox';
import { MeetingRunnerModal } from '../components/MeetingRunnerModal';
import {
  CATEGORY_ICONS,
  CATEGORY_LABELS,
  LOCATION_LABELS,
  MEETING_ITEM_META,
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
  formatClockOffset,
  formatDuration,
} from '../constants/scout';
import {
  HiPencil,
  HiDownload,
  HiClock,
  HiPlay,
  HiPrinter,
  HiDuplicate,
  HiTrash,
  HiArrowLeft,
  HiChevronDown,
  HiChevronUp,
  HiExclamationCircle,
} from 'react-icons/hi';

export function MeetingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { appUser, isAdmin } = useAuth();
  const { toast, confirm } = useToast();

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [items, setItems] = useState<MeetingItem[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [activityMap, setActivityMap] = useState<Record<string, Activity>>({});
  const [aggregatedMaterials, setAggregatedMaterials] = useState<Material[]>([]);
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const [runnerOpen, setRunnerOpen] = useState(false);
  const [lightboxAtt, setLightboxAtt] = useState<Attachment | null>(null);
  const [duplicating, setDuplicating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    loadMeeting();
  }, [id]);

  async function loadMeeting() {
    setLoading(true);
    setError(null);
    try {
      const data = await getMeetingById(id!);
      if (!data) {
        setError('Sastanak nije pronađen.');
        return;
      }
      setMeeting(data);

      const [meetingItems, atts] = await Promise.all([
        getMeetingItems(id!),
        data.attachmentCount !== 0 ? getAttachments('meeting', id!) : Promise.resolve([]),
      ]);
      setItems(meetingItems);
      setAttachments(atts);

      // Paralelno učitaj sve referencirane aktivnosti (koristi lokalni keš = ultra brzo)
      const uniqueIds = [
        ...new Set(
          meetingItems
            .filter((item) => item.type === 'ACTIVITY' && item.activityId)
            .map((item) => item.activityId!)
        ),
      ];
      const map: Record<string, Activity> = {};
      await Promise.all(
        uniqueIds.map(async (aid) => {
          try {
            const act = await getActivityById(aid);
            if (act) map[aid] = act;
          } catch {
            // Ignoriši obrisane ili privatne reference
          }
        })
      );
      setActivityMap(map);

      // Popravljena agregacija: uključuje sastanak + stavke + lokalne + bibliotečke aktivnosti
      setAggregatedMaterials(aggregateMeetingMaterials(data.materials || [], meetingItems, map));
    } catch (err) {
      setError('Greška pri učitavanju sastanka.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const isOwner = Boolean(appUser && meeting?.authorIds.includes(appUser.uid));
  const canEdit = isOwner || isAdmin;

  async function handleDuplicate() {
    if (!meeting) return;
    if (!appUser) {
      toast.info('Prijavi se da bi prilagodio sastanak u svoje nacrte.');
      navigate('/login');
      return;
    }
    setDuplicating(true);
    try {
      const newId = await duplicateMeeting(meeting, items, appUser.uid, appUser.displayName);
      toast.success('Sastanak je kopiran u tvoje nacrte! Prilagodi ga po želji.');
      navigate(`/meetings/${newId}/edit`);
    } catch {
      toast.error('Greška pri kloniranju sastanka.');
    } finally {
      setDuplicating(false);
    }
  }

  async function handleDelete() {
    if (!id) return;
    const ok = await confirm({
      title: 'Trajno obrisati sastanak?',
      message: 'Biće obrisan sastanak i sve njegove stavke. Ova akcija je nepovratna.',
      confirmLabel: 'Obriši trajno',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteMeeting(id);
      toast.success('Sastanak je obrisan.');
      navigate('/meetings');
    } catch {
      toast.error('Nije moguće obrisati sastanak.');
    }
  }

  if (loading) return <DetailSkeleton />;
  if (error || !meeting) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <ErrorMessage message={error || 'Sastanak nije pronađen.'} onRetry={loadMeeting} />
      </div>
    );
  }

  let runningMinutes = 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-up">
      <Link
        to="/meetings"
        className="no-print inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--forest-700)]"
      >
        <HiArrowLeft className="w-4 h-4" /> Nazad na sastanke
      </Link>

      <div className="print-only border-b pb-2 mb-4">
        <strong>⚜️ eVodnik — Plan izviđačkog sastanka</strong>
      </div>

      {/* Review Note */}
      {meeting.reviewNote && canEdit && meeting.status === 'DRAFT' && (
        <div className="card p-4 border-l-4 border-l-[var(--amber-500)] bg-[var(--amber-100)]/55 flex items-start gap-3">
          <HiExclamationCircle className="w-5 h-5 text-[var(--amber-600)] flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Napomena administratora za izmenu
            </p>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5">{meeting.reviewNote}</p>
          </div>
        </div>
      )}

      {/* Header card */}
      <div className="card card-wood-top p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className={STATUS_BADGE_CLASSES[meeting.status] || 'badge badge-gray'}>
              {STATUS_LABELS[meeting.status] || meeting.status}
            </span>
            <span className="badge badge-river">
              {CATEGORY_ICONS[meeting.category]} {CATEGORY_LABELS[meeting.category] || meeting.category}
            </span>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <BookmarkButton type="meeting" id={meeting.id} />
            <ShareButton title={meeting.title} text={meeting.shortDescription} />
            <button type="button" onClick={() => window.print()} className="btn btn-secondary">
              <HiPrinter className="w-4 h-4" />
              <span className="hidden sm:inline">Štampaj / PDF</span>
            </button>
          </div>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] mb-3">
          {meeting.title}
        </h1>
        <p className="text-base text-[var(--text-secondary)] leading-relaxed mb-6">
          {meeting.shortDescription}
        </p>

        {/* Action row */}
        <div className="no-print flex flex-wrap gap-2.5 pb-6 mb-6 border-b border-[var(--border-subtle)]">
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => setRunnerOpen(true)}
              className="btn btn-amber px-5 py-2.5"
            >
              <HiPlay className="w-4 h-4" /> Sprovedi sastanak
            </button>
          )}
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
            <Link to={`/meetings/${id}/edit`} className="btn btn-secondary">
              <HiPencil className="w-4 h-4" /> Izmeni
            </Link>
          )}
          {(isAdmin || (isOwner && meeting.status === 'DRAFT')) && (
            <button type="button" onClick={handleDelete} className="btn btn-ghost text-[#B43E32]">
              <HiTrash className="w-4 h-4" /> Obriši
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <InfoItem icon="⏱️" label="Ukupno trajanje" value={formatDuration(meeting.totalDurationMinutes)} />
          <InfoItem icon="🎯" label="Uzrast" value={`${meeting.ageMin}–${meeting.ageMax} god`} />
          <InfoItem
            icon="👥"
            label="Učesnici"
            value={`${meeting.recommendedParticipantsMin}–${meeting.recommendedParticipantsMax}`}
          />
          <InfoItem icon="🌲" label="Lokacija" value={LOCATION_LABELS[meeting.locationType] || meeting.locationType} />
        </div>

        {meeting.goals && meeting.goals.length > 0 && (
          <div className="mt-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--wood-600)] mb-2">
              Ciljevi sastanka
            </h3>
            <div className="flex flex-wrap gap-2">
              {meeting.goals.map((g) => (
                <span key={g} className="badge badge-river">🎯 {g}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Timeline */}
      <div className="card p-6 sm:p-8">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Tok sastanka ({items.length})
          </h2>
          {items.length > 0 && (
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              00:00 – {formatClockOffset(items.reduce((s, i) => s + (i.durationMinutes || 0), 0))}
            </span>
          )}
        </div>

        <div className="space-y-3">
          {items.map((item, index) => {
            const meta = MEETING_ITEM_META[item.type] || MEETING_ITEM_META.CUSTOM;
            const start = runningMinutes;
            runningMinutes += item.durationMinutes || 0;
            const end = runningMinutes;
            const activityRef = item.activityId ? activityMap[item.activityId] : null;
            const displayTitle =
              item.type === 'ACTIVITY'
                ? activityRef?.title || item.localActivityData?.title || item.title
                : item.title;
            const displayDesc =
              item.type === 'ACTIVITY'
                ? activityRef?.shortDescription || item.localActivityData?.shortDescription || item.description
                : item.description;
            const fullInstructions =
              activityRef?.instructions || item.localActivityData?.instructions || '';
            const isExpanded = Boolean(expandedItems[item.id]);

            return (
              <div
                key={item.id}
                className={`rounded-xl border border-[var(--border-subtle)] border-l-4 p-4 ${meta.borderClass} ${meta.bgClass}`}
              >
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="flex-shrink-0 text-center min-w-[54px]">
                    <div className="w-8 h-8 mx-auto rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] flex items-center justify-center text-xs font-bold text-[var(--text-primary)]">
                      {index + 1}
                    </div>
                    <span className="text-[10px] font-mono text-[var(--text-muted)] block mt-1">
                      {formatClockOffset(start)}–{formatClockOffset(end)}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-0.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        {meta.icon} {meta.label}
                      </span>
                      {activityRef && (
                        <Link
                          to={`/activities/${item.activityId}`}
                          className="no-print text-xs font-semibold text-[var(--forest-700)] hover:underline ml-auto"
                        >
                          Otvori aktivnost →
                        </Link>
                      )}
                    </div>
                    <h4 className="font-display text-lg font-bold text-[var(--text-primary)]">
                      {displayTitle}
                    </h4>
                    {displayDesc && (
                      <p className="text-sm text-[var(--text-secondary)] mt-0.5">{displayDesc}</p>
                    )}
                    {item.notes && (
                      <p className="text-xs text-[var(--wood-700)] mt-1.5 italic">
                        📝 {item.notes}
                      </p>
                    )}

                    {fullInstructions && (
                      <div className="mt-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedItems((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                          }
                          className="no-print inline-flex items-center gap-1 text-xs font-semibold text-[var(--forest-700)] hover:underline"
                        >
                          {isExpanded ? <HiChevronUp className="w-4 h-4" /> : <HiChevronDown className="w-4 h-4" />}
                          {isExpanded ? 'Sakrij uputstva' : 'Prikaži uputstva'}
                        </button>
                        {(isExpanded) && (
                          <div className="mt-2 p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs sm:text-sm text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">
                            {fullInstructions}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex-shrink-0 flex items-center gap-1 text-xs font-bold text-[var(--text-secondary)]">
                    <HiClock className="w-3.5 h-3.5" />
                    <span>{item.durationMinutes} min</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {items.length === 0 && (
          <p className="text-sm text-[var(--text-muted)] text-center py-8">
            Još uvek nema stavki u ovom sastanku.
          </p>
        )}
      </div>

      {/* Aggregated Offline Material Checklist */}
      <MaterialChecklist
        entityKey={`meeting-${meeting.id}`}
        materials={aggregatedMaterials}
        title="📦 Objedinjeni spisak materijala"
      />

      {/* Description */}
      {meeting.description && (
        <div className="card p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mb-3">
            Opis sastanka
          </h2>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">
            {meeting.description}
          </p>
        </div>
      )}

      {/* Preparation */}
      {meeting.preparationNotes && (
        <div className="card p-6 sm:p-8 bg-[var(--wood-100)]/45 border-[var(--wood-200)]">
          <h2 className="font-display text-xl font-bold text-[var(--wood-700)] mb-2">
            🪓 Priprema pred sastanak
          </h2>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">
            {meeting.preparationNotes}
          </p>
        </div>
      )}

      {/* Attachments */}
      {attachments.length > 0 && (
        <div className="card p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mb-4">
            📎 Prilozi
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
                    className="flex items-center gap-3 p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 hover:border-[var(--forest-500)] text-left"
                  >
                    <img src={att.dataUrl} alt={att.name} className="w-12 h-12 rounded-lg object-cover" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{att.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">{(att.size / 1024).toFixed(0)} KB</p>
                    </div>
                  </button>
                );
              }
              return (
                <a
                  key={att.id}
                  href={att.dataUrl}
                  download={att.name}
                  className="flex items-center gap-3 p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 hover:border-[var(--forest-500)]"
                >
                  <span className="text-2xl">📎</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{att.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">{(att.size / 1024).toFixed(0)} KB</p>
                  </div>
                  <HiDownload className="w-4 h-4 text-[var(--text-muted)]" />
                </a>
              );
            })}
          </div>
        </div>
      )}

      <div className="text-xs text-[var(--text-muted)] text-center pt-2">
        {meeting.primaryAuthorName ? `Autor: ${meeting.primaryAuthorName} • ` : ''}
        Poslednja izmena: {new Date(meeting.updatedAt).toLocaleDateString('sr-RS')}
      </div>

      <MeetingRunnerModal
        open={runnerOpen}
        onClose={() => setRunnerOpen(false)}
        meeting={meeting}
        items={items}
        activityMap={activityMap}
      />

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
