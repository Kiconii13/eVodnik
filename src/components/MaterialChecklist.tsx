import { useEffect, useState } from 'react';
import { HiCheck, HiRefresh } from 'react-icons/hi';
import type { Material } from '../types';
import { MATERIAL_GROUP_LABELS } from '../constants/scout';

interface MaterialChecklistProps {
  entityKey: string;
  materials: Material[];
  title?: string;
}

export function MaterialChecklist({
  entityKey,
  materials,
  title = 'Potrebni materijali',
}: MaterialChecklistProps) {
  const storageKey = `evodnik-checklist-${entityKey}`;

  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(checked));
    } catch {
      // Ignoriši ako je storage pun
    }
  }, [checked, storageKey]);

  if (!materials || materials.length === 0) return null;

  const itemKey = (m: Material, idx: number) => `${m.name.toLowerCase()}__${idx}`;
  const total = materials.length;
  const doneCount = materials.filter((m, idx) => checked[itemKey(m, idx)]).length;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  const groups: Record<string, { material: Material; idx: number }[]> = {};
  materials.forEach((material, idx) => {
    const g = material.group || 'ostalo';
    if (!groups[g]) groups[g] = [];
    groups[g].push({ material, idx });
  });

  const groupOrder = ['pribor', 'oprema', 'dokumenti', 'ostalo'];

  function toggle(key: string) {
    setChecked((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function resetAll() {
    setChecked({});
  }

  return (
    <div className="card p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">{title}</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5 no-print">
            Ček-lista se čuva offline na tvom uređaju za pripremu i teren.
          </p>
        </div>
        <div className="flex items-center gap-3 no-print">
          <span className="badge badge-forest">
            {doneCount}/{total} spakovano
          </span>
          {doneCount > 0 && (
            <button
              type="button"
              onClick={resetAll}
              className="btn btn-ghost text-xs py-1.5 px-2.5"
              title="Resetuj ček-listu"
            >
              <HiRefresh className="w-3.5 h-3.5" /> Resetuj
            </button>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="no-print h-2 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden mb-5">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[var(--forest-600)] to-[var(--amber-500)] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="space-y-5">
        {groupOrder.map((g) => {
          const list = groups[g];
          if (!list || list.length === 0) return null;
          return (
            <div key={g}>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--wood-700)] mb-2">
                {MATERIAL_GROUP_LABELS[g] || g}
              </h3>
              <ul className="space-y-2">
                {list.map(({ material: m, idx }) => {
                  const key = itemKey(m, idx);
                  const isDone = Boolean(checked[key]);
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        onClick={() => toggle(key)}
                        className={`w-full flex items-start gap-3 p-2.5 rounded-xl text-left transition-all border ${
                          isDone
                            ? 'bg-[var(--forest-100)]/60 border-[var(--forest-200)]'
                            : 'bg-[var(--bg-canvas)]/55 border-[var(--border-subtle)] hover:border-[var(--forest-500)]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                            isDone
                              ? 'bg-[var(--forest-600)] border-[var(--forest-600)] text-white'
                              : 'bg-[var(--bg-surface)] border-[var(--border-strong)]'
                          }`}
                        >
                          {isDone && <HiCheck className="w-3.5 h-3.5" />}
                        </span>
                        <span
                          className={`text-sm flex-1 leading-snug ${
                            isDone ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {m.quantity !== undefined && (
                            <span className="font-semibold mr-1">{m.quantity}</span>
                          )}
                          {m.unit && <span className="mr-1 text-[var(--text-secondary)]">{m.unit}</span>}
                          <span>{m.name}</span>
                          {m.notes && (
                            <span className="block text-xs text-[var(--text-muted)] mt-0.5">
                              {m.notes}
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
