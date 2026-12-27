import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { getActivityById, updateActivity } from '../services/activityService';
import { getAttachments, uploadFile, deleteAttachment } from '../services/storageService';
import { ActivityForm } from '../features/activities/ActivityForm';
import type { Activity, ActivityFormData, Attachment } from '../types';
import { DetailSkeleton, ErrorMessage } from '../components/CommonStates';
import { HiArrowLeft } from 'react-icons/hi';

export function EditActivityPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { appUser, isAdmin } = useAuth();
  const { toast, confirm } = useToast();
  const [activity, setActivity] = useState<Activity | null>(null);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    loadActivity();
  }, [id]);

  async function loadActivity() {
    setLoading(true);
    try {
      const data = await getActivityById(id!, false);
      if (!data) {
        setError('Aktivnost nije pronađena.');
        return;
      }
      setActivity(data);
      const atts = await getAttachments('activity', id!);
      setAttachments(atts);
    } catch (err) {
      setError('Greška pri učitavanju aktivnosti.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <DetailSkeleton />;
  if (error || !activity) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <ErrorMessage message={error || 'Aktivnost nije pronađena.'} onRetry={loadActivity} />
      </div>
    );
  }

  const isOwner = Boolean(appUser && activity.authorIds.includes(appUser.uid));
  if (!isOwner && !isAdmin) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <ErrorMessage message="Nemaš dozvolu da menjaš ovu aktivnost." />
      </div>
    );
  }

  async function handleSubmit(data: ActivityFormData, status: 'DRAFT' | 'PENDING_REVIEW') {
    if (!id) return;
    setSaving(true);
    setError(null);
    try {
      await updateActivity(id, {
        ...data,
        status,
        visibility: data.visibility,
      });
      toast.success(
        status === 'PENDING_REVIEW'
          ? 'Izmene su sačuvane i poslate na pregled.'
          : 'Izmene su sačuvane kao nacrt.'
      );
      navigate(`/activities/${id}`);
    } catch (err) {
      setError('Greška pri čuvanju izmena.');
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  async function handleUploadAttachment(file: File) {
    if (!id || !appUser) return;
    setUploading(true);
    try {
      const att = await uploadFile(file, 'activity', id, appUser.uid);
      setAttachments((prev) => [...prev, att]);
      toast.success(`Prilog "${att.name}" je dodat.`);
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteAttachment(att: Attachment) {
    const ok = await confirm({
      title: 'Obrisati prilog?',
      message: `Da li sigurno želiš da obrišeš "${att.name}"?`,
      confirmLabel: 'Obriši',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteAttachment(att);
      setAttachments((prev) => prev.filter((a) => a.id !== att.id));
      toast.success('Prilog je obrisan.');
    } catch {
      toast.error('Greška pri brisanju priloga.');
    }
  }

  const initialData: ActivityFormData = {
    title: activity.title,
    shortDescription: activity.shortDescription,
    description: activity.description,
    instructions: activity.instructions,
    ageMin: activity.ageMin,
    ageMax: activity.ageMax,
    recommendedParticipantsMin: activity.recommendedParticipantsMin,
    recommendedParticipantsMax: activity.recommendedParticipantsMax,
    durationMinutes: activity.durationMinutes,
    locationType: activity.locationType,
    category: activity.category,
    tags: activity.tags || [],
    outcomes: activity.outcomes || [],
    preparationLevel: activity.preparationLevel || 'minimal',
    estimatedCost: activity.estimatedCost || 0,
    safetyNotes: activity.safetyNotes || '',
    materials: activity.materials || [],
    visibility: activity.visibility,
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-up">
      <Link
        to={`/activities/${id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--forest-700)] mb-4"
      >
        <HiArrowLeft className="w-4 h-4" /> Nazad na aktivnost
      </Link>

      <h1 className="font-display text-3xl font-bold text-[var(--text-primary)] mb-1">
        Izmeni aktivnost
      </h1>
      <p className="text-sm text-[var(--text-muted)] mb-7">{activity.title}</p>

      {error && (
        <div className="card p-4 mb-6 border-l-4 border-l-[#B43E32] bg-[#FCECEB]/60 dark:bg-[#3A1D1B]/60 text-sm text-[#9A3328] dark:text-[#F4A39B]">
          {error}
        </div>
      )}

      <ActivityForm
        initialData={initialData}
        onSubmit={handleSubmit}
        saving={saving}
        existingAttachments={attachments}
        onUploadFile={handleUploadAttachment}
        onDeleteExistingAttachment={handleDeleteAttachment}
        uploadingAttachment={uploading}
      />
    </div>
  );
}
