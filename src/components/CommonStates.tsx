import { CompassIcon } from './NaturalMotifs';

export function Loading({ message = 'Učitavanje iz dnevnika...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[38vh] gap-3 text-[var(--forest-700)]">
      <CompassIcon className="w-12 h-12" />
      <p className="text-sm font-medium text-[var(--text-muted)]">{message}</p>
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="skeleton-wood h-5 w-24 rounded-full" />
            <div className="skeleton-wood h-4 w-14 rounded-full" />
          </div>
          <div className="skeleton-wood h-5 w-3/4 rounded-lg" />
          <div className="space-y-1.5">
            <div className="skeleton-wood h-3.5 w-full rounded" />
            <div className="skeleton-wood h-3.5 w-5/6 rounded" />
          </div>
          <div className="flex gap-2 pt-2">
            <div className="skeleton-wood h-4 w-16 rounded-full" />
            <div className="skeleton-wood h-4 w-20 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="skeleton-wood h-4 w-36 rounded" />
      <div className="card p-8 space-y-5">
        <div className="flex gap-2">
          <div className="skeleton-wood h-6 w-24 rounded-full" />
          <div className="skeleton-wood h-6 w-28 rounded-full" />
        </div>
        <div className="skeleton-wood h-8 w-2/3 rounded-lg" />
        <div className="skeleton-wood h-4 w-full rounded" />
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton-wood h-20 rounded-xl" />
          ))}
        </div>
      </div>
      <div className="card p-8 space-y-3">
        <div className="skeleton-wood h-6 w-32 rounded" />
        <div className="skeleton-wood h-4 w-full rounded" />
        <div className="skeleton-wood h-4 w-5/6 rounded" />
        <div className="skeleton-wood h-4 w-4/6 rounded" />
      </div>
    </div>
  );
}

export function EmptyState({
  icon = '🌲',
  title,
  description,
  action,
}: {
  icon?: string;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="card flex flex-col items-center justify-center py-14 px-6 text-center border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/75">
      <span className="text-5xl mb-3 animate-leaf-sway inline-block">{icon}</span>
      <h3 className="font-display text-xl font-bold text-[var(--text-primary)] mb-1.5">{title}</h3>
      {description && (
        <p className="text-sm text-[var(--text-muted)] max-w-md mb-5 leading-relaxed">{description}</p>
      )}
      {action && (
        <button onClick={action.onClick} className="btn btn-primary">
          {action.label}
        </button>
      )}
    </div>
  );
}

export function ErrorMessage({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card flex flex-col items-center justify-center py-14 px-6 text-center border-[#D89A92]/60">
      <span className="text-5xl mb-3">⚠️</span>
      <h3 className="font-display text-xl font-bold text-[var(--text-primary)] mb-1.5">
        Došlo je do greške
      </h3>
      <p className="text-sm text-[var(--text-muted)] max-w-md mb-5">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn btn-secondary">
          Pokušaj ponovo
        </button>
      )}
    </div>
  );
}
