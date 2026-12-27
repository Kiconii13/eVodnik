import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { getMeetingById, getMeetingItems, saveMeetingWithItems } from '../services/meetingService';
import { getAttachments, uploadFile, deleteAttachment } from '../services/storageService';
import { MeetingBuilder } from '../features/meetings/MeetingBuilder';
import type { Attachment, Meeting, MeetingFormData, MeetingItem } from '../types';
import { DetailSkeleton, ErrorMessage } from '../components/CommonStates';
import { HiArrowLeft } from 'react-icons/hi';

export function EditMeetingPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { appUser, isAdmin } = useAuth();
  const { toast, confirm } = useToast();

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [items, setItems] = useState<MeetingItem[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    loadData();
  }, [id]);

  async function loadData() {
    setLoading(true);
    try {
      const data = await getMeetingById(id!, false);
      if (!data) {
        setError('Sastanak nije pronađen.');
        return;
      }
      setMeeting(data);
      const [meetingItems, atts] = await Promise.all([
        getMeetingItems(id!),
        getAttachments('meeting', id!),
      ]);
      setItems(meetingItems);
      setAttachments(atts);
    } catch (err) {
      setError('Greška pri učitavanju sastanka.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <DetailSkeleton />;
  if (error || !meeting) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <ErrorMessage message={error || 'Sastanak nije pronađen.'} onRetry={loadData} />
      </div>
    );
  }

  const isOwner = Boolean(appUser && meeting.authorIds.includes(appUser.uid));
  if (!isOwner && !isAdmin) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <ErrorMessage message="Nemaš dozvolu da menjaš ovaj sastanak." />
      </div>
    );
  }

  const initialForm: MeetingFormData = {
    title: meeting.title,
    shortDescription: meeting.shortDescription,
    description: meeting.description,
    ageMin: meeting.ageMin,
    ageMax: meeting.ageMax,
    recommendedParticipantsMin: meeting.recommendedParticipantsMin,
    recommendedParticipantsMax: meeting.recommendedParticipantsMax,
    locationType: meeting.locationType,
    category: meeting.category,
    tags: meeting.tags || [],
    goals: meeting.goals || [],
    preparationNotes: meeting.preparationNotes || '',
    materials: meeting.materials || [],
    visibility: meeting.visibility,
  };

  async function handleSave(payload: {
    form: MeetingFormData;
    items: MeetingItem[];
    deletedItemIds: string[];
    status: 'DRAFT' | 'PENDING_REVIEW';
  }) {
    if (!id) return;
    setSaving(true);
    try {
      await saveMeetingWithItems(
        id,
        { ...payload.form, status: payload.status, visibility: payload.form.visibility },
        payload.items,
        payload.deletedItemIds
      );
      toast.success(
        payload.status === 'PENDING_REVIEW'
          ? 'Izmene su sačuvane i poslate na pregled.'
          : 'Izmene sastanka su sačuvane.'
      );
      navigate(`/meetings/${id}`);
    } catch (err) {
      console.error(err);
      toast.error('Greška pri čuvanju izmena.');
    } finally {
      setSaving(false);
    }
  }

  async function handleUploadAttachment(file: File) {
    if (!id || !appUser) return;
    setUploading(true);
    try {
      const att = await uploadFile(file, 'meeting', id, appUser.uid);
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

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-up">
      <Link
        to={`/meetings/${id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--forest-700)] mb-4"
      >
        <HiArrowLeft className="w-4 h-4" /> Nazad na sastanak
      </Link>

      <h1 className="font-display text-3xl font-bold text-[var(--text-primary)] mb-1">
        Izmeni sastanak
      </h1>
      <p className="text-sm text-[var(--text-muted)] mb-7">{meeting.title}</p>

      <MeetingBuilder
        mode="edit"
        initialForm={initialForm}
        initialItems={items}
        onSave={handleSave}
        saving={saving}
        existingAttachments={attachments}
        onUploadFile={handleUploadAttachment}
        onDeleteExistingAttachment={handleDeleteAttachment}
        uploadingAttachment={uploading}
      />
    </div>
  );
}
