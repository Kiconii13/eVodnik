import { useEffect, useState } from 'react';
import {
  HiX,
  HiPlay,
  HiPause,
  HiRefresh,
  HiChevronLeft,
  HiChevronRight,
  HiVolumeUp,
  HiVolumeOff,
  HiCheckCircle,
} from 'react-icons/hi';
import type { Activity, Meeting, MeetingItem } from '../types';
import { MEETING_ITEM_META, formatDuration } from '../constants/scout';

interface MeetingRunnerModalProps {
  open: boolean;
  onClose: () => void;
  meeting: Meeting;
  items: MeetingItem[];
  activityMap: Record<string, Activity>;
}

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
    osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.16); // E5
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.82);
  } catch {
    // Audio nije dostupan — ignoriši tiho
  }
}

export function MeetingRunnerModal({
  open,
  onClose,
  meeting,
  items,
  activityMap,
}: MeetingRunnerModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [running, setRunning] = useState(false);
  const [muted, setMuted] = useState(false);
  const [finishedStep, setFinishedStep] = useState(false);

  const currentItem = items[stepIndex];
  const totalMeetingMinutes = items.reduce((s, i) => s + (i.durationMinutes || 0), 0);
  const completedMinutes = items
    .slice(0, stepIndex)
    .reduce((s, i) => s + (i.durationMinutes || 0), 0);

  useEffect(() => {
    if (!open || !currentItem) return;
    setSecondsLeft(Math.max(1, currentItem.durationMinutes || 1) * 60);
    setRunning(false);
    setFinishedStep(false);
  }, [open, stepIndex, currentItem]);

  useEffect(() => {
    if (!open || !running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setFinishedStep(true);
          if (!muted) playGentleChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, running, muted]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || items.length === 0 || !currentItem) return null;

  const meta = MEETING_ITEM_META[currentItem.type] || MEETING_ITEM_META.CUSTOM;
  const linkedActivity = currentItem.activityId ? activityMap[currentItem.activityId] : null;
  const displayTitle =
    currentItem.type === 'ACTIVITY'
      ? linkedActivity?.title || currentItem.localActivityData?.title || currentItem.title
      : currentItem.title;
  const instructions =
    linkedActivity?.instructions || currentItem.localActivityData?.instructions || '';
  const description =
    linkedActivity?.description ||
    currentItem.localActivityData?.description ||
    currentItem.description ||
    '';
  const safetyNotes = linkedActivity?.safetyNotes || '';
  const stepMaterials = [
    ...(currentItem.materials || []),
    ...(currentItem.localActivityData?.materials || []),
    ...(linkedActivity?.materials || []),
  ];

  const totalStepSec = Math.max(1, currentItem.durationMinutes || 1) * 60;
  const elapsedStepSec = Math.max(0, totalStepSec - secondsLeft);
  const overallProgress =
    totalMeetingMinutes > 0
      ? Math.min(100, Math.round(((completedMinutes + elapsedStepSec / 60) / totalMeetingMinutes) * 100))
      : 0;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div
      className="no-print fixed inset-0 z-[100] bg-[#0F1E15]/94 text-[#F6F1E7] flex flex-col overflow-hidden backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`Sprovedi sastanak: ${meeting.title}`}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-white/10">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#E0A96D]">
            🏕️ Režim vođenja uživo
          </p>
          <h2 className="font-display text-lg sm:text-xl font-bold truncate">{meeting.title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMuted((prev) => !prev)}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 transition-colors"
            title={muted ? 'Uključi zvuk zvona' : 'Utišaj zvono'}
            aria-label={muted ? 'Uključi zvuk' : 'Utišaj zvuk'}
          >
            {muted ? <HiVolumeOff className="w-5 h-5" /> : <HiVolumeUp className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 transition-colors"
            aria-label="Zatvori režim vođenja"
          >
            <HiX className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Overall Progress */}
      <div className="h-1.5 w-full bg-white/10">
        <div
          className="h-full bg-gradient-to-r from-[#40916C] to-[#E07A22] transition-all duration-500"
          style={{ width: `${overallProgress}%` }}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 sm:py-8">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Step pill */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 text-sm font-semibold">
              <span>{meta.icon}</span>
              <span>{meta.label}</span>
              <span className="opacity-65">•</span>
              <span>
                Stavka {stepIndex + 1} od {items.length}
              </span>
            </span>
            <span className="text-xs text-[#C6D2C5]">
              Ukupno trajanje: {formatDuration(totalMeetingMinutes)} ({overallProgress}%)
            </span>
          </div>

          {/* Big Title & Timer */}
          <div className="rounded-3xl bg-white/6 border border-white/12 p-6 sm:p-8 text-center">
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-white mb-5">
              {displayTitle}
            </h1>

            <div
              className={`font-mono text-6xl sm:text-8xl font-bold tracking-tight tabular-nums transition-colors ${
                finishedStep
                  ? 'text-[#F59E45] animate-ember-glow'
                  : running
                  ? 'text-[#A8DFBF]'
                  : 'text-white'
              }`}
            >
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </div>

            {finishedStep && (
              <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#F8BA73]">
                <HiCheckCircle className="w-5 h-5" /> Vreme za ovu stavku je isteklo!
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => {
                  setFinishedStep(false);
                  setRunning((prev) => !prev);
                }}
                className={`btn px-7 py-3.5 text-base rounded-2xl ${
                  running ? 'bg-white/15 hover:bg-white/25 text-white' : 'btn-amber'
                }`}
              >
                {running ? <HiPause className="w-5 h-5" /> : <HiPlay className="w-5 h-5" />}
                <span>{running ? 'Pauziraj' : 'Pokreni tajmer'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSecondsLeft((prev) => prev + 60)}
                className="btn bg-white/10 hover:bg-white/20 text-white py-3.5 px-4 rounded-2xl"
              >
                +1 min
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setFinishedStep(false);
                  setSecondsLeft(Math.max(1, currentItem.durationMinutes || 1) * 60);
                }}
                className="btn bg-white/10 hover:bg-white/20 text-white py-3.5 px-4 rounded-2xl"
                title="Resetuj vreme stavke"
              >
                <HiRefresh className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Notes & Instructions */}
          {(currentItem.notes || description || instructions) && (
            <div className="rounded-2xl bg-white/6 border border-white/10 p-5 sm:p-6 space-y-4">
              {currentItem.notes && (
                <div className="rounded-xl bg-[#E07A22]/15 border border-[#E07A22]/30 p-3.5 text-sm text-[#FDE5C6]">
                  <strong>Napomena vođe:</strong> {currentItem.notes}
                </div>
              )}
              {description && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#9FB7A4] mb-1.5">
                    Opis
                  </h3>
                  <p className="text-sm sm:text-base text-[#EAE4D8] whitespace-pre-wrap leading-relaxed">
                    {description}
                  </p>
                </div>
              )}
              {instructions && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#9FB7A4] mb-1.5">
                    Uputstva
                  </h3>
                  <p className="text-sm sm:text-base text-[#EAE4D8] whitespace-pre-wrap leading-relaxed">
                    {instructions}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Materials & Safety */}
          {(stepMaterials.length > 0 || safetyNotes) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {stepMaterials.length > 0 && (
                <div className="rounded-2xl bg-white/6 border border-white/10 p-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#9FB7A4] mb-2">
                    Materijal za ovaj korak
                  </h3>
                  <ul className="space-y-1.5 text-sm text-[#EAE4D8]">
                    {stepMaterials.map((m, i) => (
                      <li key={i}>
                        • {m.quantity ? `${m.quantity} ` : ''}
                        {m.unit ? `${m.unit} ` : ''}
                        {m.name}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {safetyNotes && (
                <div className="rounded-2xl bg-[#E07A22]/12 border border-[#E07A22]/30 p-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#F8BA73] mb-2">
                    ⚠️ Bezbednost
                  </h3>
                  <p className="text-sm text-[#FDE5C6] whitespace-pre-wrap leading-relaxed">
                    {safetyNotes}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Step Controls */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-t border-white/10 bg-[#0B1610]">
        <button
          type="button"
          disabled={stepIndex === 0}
          onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
          className="btn bg-white/10 hover:bg-white/20 text-white disabled:opacity-35 px-4 py-2.5"
        >
          <HiChevronLeft className="w-5 h-5" />
          <span className="hidden sm:inline">Prethodna</span>
        </button>

        {/* Step dots */}
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-[50vw] py-1">
          {items.map((it, idx) => (
            <button
              key={it.id}
              type="button"
              onClick={() => setStepIndex(idx)}
              title={`${idx + 1}. ${it.title}`}
              className={`h-2.5 rounded-full transition-all flex-shrink-0 ${
                idx === stepIndex
                  ? 'w-7 bg-[#E07A22]'
                  : idx < stepIndex
                  ? 'w-2.5 bg-[#4EA877]'
                  : 'w-2.5 bg-white/25 hover:bg-white/45'
              }`}
            />
          ))}
        </div>

        {stepIndex < items.length - 1 ? (
          <button
            type="button"
            onClick={() => setStepIndex((i) => Math.min(items.length - 1, i + 1))}
            className="btn btn-primary px-4 py-2.5"
          >
            <span className="hidden sm:inline">Sledeća stavka</span>
            <HiChevronRight className="w-5 h-5" />
          </button>
        ) : (
          <button type="button" onClick={onClose} className="btn btn-amber px-4 py-2.5">
            Završi sastanak
          </button>
        )}
      </div>
    </div>
  );
}
