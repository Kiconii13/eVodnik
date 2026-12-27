/**
 * Ručno crtani SVG motivi inspirisani šumom, drvetom i izviđaštvom.
 * 0 eksternih slika — ultra-lagano za besplatni Firebase Hosting limit.
 */

export function ScoutEmblem({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#1E432C" />
      <rect x="3.5" y="3.5" width="57" height="57" rx="12.5" stroke="#D7B274" strokeWidth="1.5" strokeOpacity="0.48" />
      <path
        d="M32 10C30 16 25 22 25 28.5C25 32.5 27.8 35.4 30.8 36.2V44H25.5C22.5 44 20.5 41.5 20.5 38.5C20.5 36.3 21.8 34.4 23.6 33.4C19.6 32.5 16.5 35.2 16.5 39.2C16.5 44.3 20.8 48 26.8 48H30.5V54H33.5V48H37.2C43.2 48 47.5 44.3 47.5 39.2C47.5 35.2 44.4 32.5 40.4 33.4C42.2 34.4 43.5 36.3 43.5 38.5C43.5 41.5 41.5 44 38.5 44H33.2V36.2C36.2 35.4 39 32.5 39 28.5C39 22 34 16 32 10Z"
        fill="#EED3A1"
      />
      <circle cx="32" cy="46" r="3" fill="#E07A22" />
    </svg>
  );
}

export function ForestSilhouette({
  className = 'w-full h-16 sm:h-24',
  fillColor = 'var(--bg-canvas)',
  backColor = 'rgba(22, 48, 32, 0.35)',
}: {
  className?: string;
  fillColor?: string;
  backColor?: string;
}) {
  return (
    <svg
      viewBox="0 0 1440 120"
      fill="none"
      preserveAspectRatio="none"
      className={className}
      aria-hidden="true"
    >
      {/* Distant mountain ridge & soft treeline */}
      <path
        d="M0 95 L90 55 L180 78 L280 40 L400 72 L520 46 L650 76 L790 36 L930 68 L1080 42 L1210 74 L1340 48 L1440 72 L1440 120 L0 120 Z"
        fill={backColor}
      />
      {/* Foreground pine silhouettes */}
      <path
        d="M0 120 V98 L22 72 L34 86 L48 58 L64 88 L76 76 L98 102
           L140 100 L158 70 L170 84 L188 48 L208 86 L220 74 L244 102
           L300 106 L328 74 L344 88 L364 56 L382 88 L400 72 L426 104
           L490 102 L516 78 L534 90 L554 62 L572 90 L592 78 L620 106
           L690 104 L718 68 L734 82 L754 44 L774 84 L790 68 L818 104
           L890 102 L916 76 L934 88 L954 58 L972 88 L994 74 L1022 104
           L1090 102 L1116 70 L1132 84 L1154 50 L1174 86 L1192 72 L1220 104
           L1286 100 L1312 72 L1330 86 L1352 54 L1372 86 L1392 70 L1418 98 L1440 94 V120 Z"
        fill={fillColor}
      />
    </svg>
  );
}

export function CompassIcon({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="26" stroke="currentColor" strokeWidth="2.5" strokeOpacity="0.28" />
      <circle cx="32" cy="32" r="20" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 4" strokeOpacity="0.4" />
      <g className="animate-compass" style={{ transformOrigin: '32px 32px' }}>
        <path d="M32 11 L38 32 L32 36 L26 32 Z" fill="var(--amber-500)" />
        <path d="M32 53 L26 32 L32 28 L38 32 Z" fill="var(--forest-600)" />
        <circle cx="32" cy="32" r="3.2" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

export function WoodGrainDivider({ className = 'my-8' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[var(--border-strong)] to-[var(--border-strong)]" />
      <span className="text-[var(--wood-500)] text-sm select-none">🌲</span>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[var(--border-strong)] to-[var(--border-strong)]" />
    </div>
  );
}
