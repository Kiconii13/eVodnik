import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { createMeetingWithItems, updateMeeting } from '../services/meetingService';
import { uploadFile } from '../services/storageService';
import { MeetingBuilder } from '../features/meetings/MeetingBuilder';
import type { MeetingFormData, MeetingItem } from '../types';
import { HiArrowLeft } from 'react-icons/hi';

export function CreateMeetingPage() {
  const navigate = useNavigate();
  const { appUser } = useAuth();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  async function handleSave(payload: {
    form: MeetingFormData;
    items: MeetingItem[];
    deletedItemIds: string[];
    status: 'DRAFT' | 'PENDING_REVIEW';
  }) {
    if (!appUser) return;
    setSaving(true);
    try {
      // Prvo kreiraj kao DRAFT ako ima priloga, pa otpremi priloge, pa prebaci status ako treba
      const initialStatus = pendingFiles.length > 0 ? 'DRAFT' : payload.status;
      const meetingId = await createMeetingWithItems(
        payload.form,
        payload.items,
        initialStatus,
        appUser.uid,
        appUser.displayName
      );

      for (const file of pendingFiles) {
        try {
          await uploadFile(file, 'meeting', meetingId, appUser.uid);
        } catch (err) {
          toast.warning(`Prilog "${file.name}" nije otpremljen: ${(err as Error).message}`);
        }
      }

      if (pendingFiles.length > 0 && payload.status === 'PENDING_REVIEW') {
        await updateMeeting(meetingId, { status: 'PENDING_REVIEW' });
      }

      toast.success(
        payload.status === 'PENDING_REVIEW'
          ? 'Sastanak je sačuvan i poslat na objavljivanje!'
          : 'Sastanak je sačuvan kao nacrt.'
      );
      navigate(`/meetings/${meetingId}`);
    } catch (err) {
      console.error('Greška pri kreiranju sastanka:', err);
      toast.error('Greška pri čuvanju sastanka. Pokušaj ponovo.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-up">
      <Link
        to="/meetings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--forest-700)] mb-4"
      >
        <HiArrowLeft className="w-4 h-4" /> Nazad na sastanke
      </Link>

      <h1 className="font-display text-3xl font-bold text-[var(--text-primary)] mb-1">
        Novi sastanak
      </h1>
      <p className="text-sm text-[var(--text-muted)] mb-7">
        Sastavi kompletan tok sastanka — ništa se ne upisuje u bazu dok ne klikneš „Sačuvaj”.
      </p>

      <MeetingBuilder
        mode="create"
        onSave={handleSave}
        saving={saving}
        pendingFiles={pendingFiles}
        onAddPendingFiles={(files) => setPendingFiles((prev) => [...prev, ...files])}
        onRemovePendingFile={(idx) => setPendingFiles((prev) => prev.filter((_, i) => i !== idx))}
      />
    </div>
  );
}
