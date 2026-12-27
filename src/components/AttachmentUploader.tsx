import { useRef, useState } from 'react';
import { HiCloudUpload, HiTrash, HiDocumentText } from 'react-icons/hi';
import type { Attachment } from '../types';
import { getFileIcon, validateFile } from '../services/storageService';
import { useToast } from '../contexts/ToastContext';

interface AttachmentUploaderProps {
  /** Postojeći prilozi već sačuvani u Firestore-u (Edit mod) */
  existingAttachments?: Attachment[];
  /** Fajlovi koji čekaju na upload posle čuvanja novog entiteta (Create mod) */
  pendingFiles?: File[];
  onAddPendingFiles?: (files: File[]) => void;
  onRemovePendingFile?: (index: number) => void;
  /** Direktan upload (Edit mod) */
  onUploadFile?: (file: File) => Promise<void>;
  onDeleteExisting?: (att: Attachment) => Promise<void>;
  uploading?: boolean;
}

export function AttachmentUploader({
  existingAttachments = [],
  pendingFiles = [],
  onAddPendingFiles,
  onRemovePendingFile,
  onUploadFile,
  onDeleteExisting,
  uploading = false,
}: AttachmentUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [dragging, setDragging] = useState(false);

  async function processFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const valid: File[] = [];

    for (const file of files) {
      const error = validateFile(file);
      if (error) {
        toast.error(error);
      } else {
        valid.push(file);
      }
    }

    if (valid.length === 0) return;

    if (onUploadFile) {
      for (const f of valid) {
        try {
          await onUploadFile(f);
        } catch (err) {
          toast.error((err as Error).message || 'Greška pri dodavanju priloga.');
        }
      }
    } else if (onAddPendingFiles) {
      onAddPendingFiles(valid);
    }

    if (inputRef.current) inputRef.current.value = '';
  }

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          processFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={`rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-all ${
          dragging
            ? 'border-[var(--forest-500)] bg-[var(--forest-100)]/70'
            : 'border-[var(--border-strong)] bg-[var(--bg-canvas)]/60 hover:border-[var(--forest-500)]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.webp"
          className="hidden"
          onChange={(e) => processFiles(e.target.files)}
        />
        <HiCloudUpload className="w-9 h-9 mx-auto text-[var(--forest-600)] mb-2" />
        <p className="text-sm font-semibold text-[var(--text-primary)]">
          {uploading ? 'Kompresujem i otpremam prilog...' : 'Prevuci fajl ovde ili klikni za izbor'}
        </p>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Slike (PNG, JPG, WEBP) se automatski kompresuju • Dokumenti (PDF, DOC, DOCX, TXT) do 700 KB • 100% besplatno
        </p>
      </div>

      {/* Pending queue (Create mod) */}
      {pendingFiles.length > 0 && (
        <ul className="space-y-2">
          {pendingFiles.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex items-center gap-3 p-3 rounded-xl bg-[var(--amber-100)]/55 border border-[var(--amber-200)]"
            >
              <span className="text-lg">{getFileIcon(file.type)}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[var(--text-primary)] truncate">{file.name}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  {(file.size / 1024).toFixed(0)} KB • Biće dodato pri čuvanju
                </p>
              </div>
              {onRemovePendingFile && (
                <button
                  type="button"
                  onClick={() => onRemovePendingFile(idx)}
                  className="p-1.5 rounded-lg text-[#B43E32] hover:bg-[#FCECEB] dark:hover:bg-[#3A1D1B]"
                  aria-label="Ukloni fajl"
                >
                  <HiTrash className="w-4 h-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Existing saved attachments (Edit mod) */}
      {existingAttachments.length > 0 && (
        <ul className="space-y-2">
          {existingAttachments.map((att) => (
            <li
              key={att.id}
              className="flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-surface-muted)]/60 border border-[var(--border-subtle)]"
            >
              {att.contentType.includes('image') ? (
                <img
                  src={att.dataUrl}
                  alt={att.name}
                  className="w-10 h-10 rounded-lg object-cover flex-shrink-0 border border-[var(--border-subtle)]"
                />
              ) : (
                <HiDocumentText className="w-7 h-7 text-[var(--wood-600)] flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[var(--text-primary)] truncate">{att.name}</p>
                <p className="text-xs text-[var(--text-muted)]">{(att.size / 1024).toFixed(0)} KB</p>
              </div>
              {onDeleteExisting && (
                <button
                  type="button"
                  onClick={() => onDeleteExisting(att)}
                  className="p-1.5 rounded-lg text-[#B43E32] hover:bg-[#FCECEB] dark:hover:bg-[#3A1D1B]"
                  aria-label="Obriši prilog"
                >
                  <HiTrash className="w-4 h-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
