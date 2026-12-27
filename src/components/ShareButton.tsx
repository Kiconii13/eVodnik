import { HiShare } from 'react-icons/hi';
import { useToast } from '../contexts/ToastContext';

interface ShareButtonProps {
  title: string;
  text?: string;
  className?: string;
}

export function ShareButton({ title, text, className = '' }: ShareButtonProps) {
  const { toast } = useToast();

  async function handleShare() {
    const url = window.location.href;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text: text || title, url });
        return;
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link je kopiran — spreman za deljenje sa vodom!');
    } catch {
      toast.warning('Kopiraj link iz adresne trake pregledača.');
    }
  }

  return (
    <button type="button" onClick={handleShare} className={`no-print btn btn-secondary ${className}`}>
      <HiShare className="w-4 h-4" />
      <span>Podeli</span>
    </button>
  );
}
