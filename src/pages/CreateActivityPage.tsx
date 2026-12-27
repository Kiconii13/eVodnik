import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { createActivity, updateActivity } from '../services/activityService';
import { uploadFile } from '../services/storageService';
import { ActivityForm } from '../features/activities/ActivityForm';
import type { ActivityFormData } from '../types';
import { HiArrowLeft } from 'react-icons/hi';

export function CreateActivityPage() {
  const navigate = useNavigate();
  const { appUser } = useAuth();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(data: ActivityFormData, status: 'DRAFT' | 'PENDING_REVIEW') {
    if (!appUser) return;
    setSaving(true);
    setError(null);
    try {
      const id = await createActivity(data, appUser.uid, appUser.displayName);

      // Otpremi eventualne priloge dok je aktivnost još u DRAFT statusu
      for (const file of pendingFiles) {
        try {
          await uploadFile(file, 'activity', id, appUser.uid);
        } catch (err) {
          toast.warning(`Prilog "${file.name}" nije otpremljen: ${(err as Error).message}`);
        }
      }

      if (status === 'PENDING_REVIEW') {
        await updateActivity(id, { status: 'PENDING_REVIEW' });
        toast.success('Aktivnost je poslata na pregled administratoru!');
      } else {
        toast.success('Aktivnost je sačuvana kao nacrt.');
      }

      navigate(`/activities/${id}`);
    } catch (err) {
      setError('Greška pri čuvanju aktivnosti. Pokušaj ponovo.');
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-up">
      <Link
        to="/activities"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--forest-700)] mb-4"
      >
        <HiArrowLeft className="w-4 h-4" /> Nazad na aktivnosti
      </Link>

      <h1 className="font-display text-3xl font-bold text-[var(--text-primary)] mb-1">
        Nova aktivnost
      </h1>
      <p className="text-sm text-[var(--text-muted)] mb-7">
        Unesi novu aktivnost u svoj terenski dnevnik ili je podeli sa zajednicom.
      </p>

      {error && (
        <div className="card p-4 mb-6 border-l-4 border-l-[#B43E32] bg-[#FCECEB]/60 dark:bg-[#3A1D1B]/60 text-sm text-[#9A3328] dark:text-[#F4A39B]">
          {error}
        </div>
      )}

      <ActivityForm
        onSubmit={handleSubmit}
        saving={saving}
        pendingFiles={pendingFiles}
        onAddPendingFiles={(files) => setPendingFiles((prev) => [...prev, ...files])}
        onRemovePendingFile={(idx) => setPendingFiles((prev) => prev.filter((_, i) => i !== idx))}
      />
    </div>
  );
}
