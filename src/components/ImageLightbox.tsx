import { useEffect } from 'react';
import { HiX, HiDownload } from 'react-icons/hi';
import type { Attachment } from '../types';

export function ImageLightbox({
  attachment,
  onClose,
}: {
  attachment: Attachment | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!attachment) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [attachment, onClose]);

  if (!attachment) return null;

  return (
    <div
      className="no-print fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={attachment.name}
    >
      <div
        className="relative max-w-4xl max-h-[90vh] flex flex-col items-center gap-3 animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-full flex items-center justify-between text-white px-1">
          <span className="text-sm font-medium truncate max-w-[70%]">{attachment.name}</span>
          <div className="flex items-center gap-2">
            <a
              href={attachment.dataUrl}
              download={attachment.name}
              className="btn bg-white/15 hover:bg-white/25 text-white py-1.5 px-3 text-xs"
            >
              <HiDownload className="w-4 h-4" /> Preuzmi
            </a>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-white/15 hover:bg-white/25 text-white"
              aria-label="Zatvori prikaz slike"
            >
              <HiX className="w-5 h-5" />
            </button>
          </div>
        </div>
        <img
          src={attachment.dataUrl}
          alt={attachment.name}
          className="max-h-[80vh] max-w-full rounded-xl shadow-2xl object-contain bg-black/40"
        />
      </div>
    </div>
  );
}
