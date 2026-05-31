'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import {
  DAYS_SHORT, formatSlot, formatDateShort,
  getWeekStart, getWeekDates, toISODate,
} from '@/lib/utils';

interface Props {
  memberId: string;
  groupSlug: string;
  initialSlots?: { date: string; slot: number }[];
  gcalSuccess?: boolean;
  gcalConfigured?: boolean;
  gcalTimezone?: string;
}

export default function AvailabilityGrid({
  memberId,
  groupSlug,
  initialSlots = [],
  gcalSuccess = false,
  gcalConfigured = false,
  gcalTimezone,
}: Props) {
  const todayStart = getWeekStart(); // Sunday of the current week

  const [weekStart, setWeekStart] = useState<Date>(todayStart);
  // freeMap: ISO date → Set of free slot numbers
  const [freeMap, setFreeMap] = useState<Map<string, Set<number>>>(() => {
    const m = new Map<string, Set<number>>();
    for (const { date, slot } of initialSlots) {
      if (!m.has(date)) m.set(date, new Set());
      m.get(date)!.add(slot);
    }
    return m;
  });

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const dragMode = useRef<'add' | 'remove' | null>(null);
  const isDragging = useRef(false);

  const weekDates = getWeekDates(weekStart);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const isPast = (date: Date) => date < today;

  const toggle = useCallback((dateStr: string, slot: number, mode: 'add' | 'remove') => {
    setFreeMap(prev => {
      const next = new Map(prev);
      if (!next.has(dateStr)) next.set(dateStr, new Set());
      const slots = new Set(next.get(dateStr)!);
      mode === 'add' ? slots.add(slot) : slots.delete(slot);
      next.set(dateStr, slots);
      return next;
    });
  }, []);

  const handleMouseDown = (dateStr: string, slot: number) => {
    const isFree = freeMap.get(dateStr)?.has(slot) ?? false;
    dragMode.current = isFree ? 'remove' : 'add';
    isDragging.current = true;
    toggle(dateStr, slot, dragMode.current);
  };

  const handleMouseEnter = (dateStr: string, slot: number) => {
    if (isDragging.current && dragMode.current) {
      toggle(dateStr, slot, dragMode.current);
    }
  };

  // Touch equivalents — use elementFromPoint so dragging across cells works
  const cellFromTouch = (touch: React.Touch) => {
    const el = document.elementFromPoint(touch.clientX, touch.clientY) as HTMLElement | null;
    const dateStr = el?.dataset?.date;
    const slotStr = el?.dataset?.slot;
    return dateStr && slotStr !== undefined ? { dateStr, slot: Number(slotStr) } : null;
  };

  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    const cell = cellFromTouch(e.touches[0]);
    if (!cell) return;
    e.preventDefault();
    const isFree = freeMap.get(cell.dateStr)?.has(cell.slot) ?? false;
    dragMode.current = isFree ? 'remove' : 'add';
    isDragging.current = true;
    toggle(cell.dateStr, cell.slot, dragMode.current);
  }, [freeMap, toggle]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (!isDragging.current || !dragMode.current) return;
    e.preventDefault();
    const cell = cellFromTouch(e.touches[0]);
    if (cell) toggle(cell.dateStr, cell.slot, dragMode.current);
  }, [toggle]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const up = () => { isDragging.current = false; dragMode.current = null; };
    window.addEventListener('mouseup', up);
    window.addEventListener('touchend', up);
    return () => {
      window.removeEventListener('mouseup', up);
      window.removeEventListener('touchend', up);
    };
  }, []);

  const prevWeek = () => {
    setWeekStart(prev => {
      const d = new Date(prev);
      d.setDate(d.getDate() - 7);
      return d < todayStart ? todayStart : d;
    });
  };

  const nextWeek = () => {
    setWeekStart(prev => {
      const d = new Date(prev);
      d.setDate(d.getDate() + 7);
      return d;
    });
  };

  const isCurrentWeek = weekStart.getTime() === todayStart.getTime();

  const selectWeek = () => {
    setFreeMap(prev => {
      const next = new Map(prev);
      for (const d of weekDates) {
        if (isPast(d)) continue;
        const dateStr = toISODate(d);
        const slots = new Set<number>();
        for (let s = 0; s < 48; s++) slots.add(s);
        next.set(dateStr, slots);
      }
      return next;
    });
  };

  const clearWeek = () => {
    setFreeMap(prev => {
      const next = new Map(prev);
      for (const d of weekDates) {
        next.set(toISODate(d), new Set());
      }
      return next;
    });
  };

  const save = async () => {
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      const slots: { date: string; slot: number }[] = [];
      for (const [date, slotSet] of freeMap) {
        for (const slot of slotSet) {
          slots.push({ date, slot });
        }
      }
      const res = await fetch(`/api/members/${memberId}/availability`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slots }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? 'Save failed.');
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const totalSelected = Array.from(freeMap.values()).reduce((n, s) => n + s.size, 0);

  return (
    <div className="flex flex-col gap-4">
      {gcalSuccess && (
        <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800">
          Google Calendar imported for the next 4 weeks. Review and adjust below, then save.
          {gcalTimezone && (
            <span className="ml-2 text-green-600 font-mono text-xs">(timezone: {gcalTimezone})</span>
          )}
        </div>
      )}

      {/* Week navigation */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={prevWeek}
          disabled={isCurrentWeek}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          aria-label="Previous week"
        >
          ←
        </button>
        <span className="text-sm font-semibold text-gray-800 min-w-48 text-center">
          {formatDateShort(weekDates[0])} – {formatDateShort(weekDates[6])}, {weekDates[0].getFullYear()}
        </span>
        <button
          onClick={nextWeek}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          aria-label="Next week"
        >
          →
        </button>

        <div className="ml-auto flex items-center gap-2 flex-wrap">
          {gcalConfigured && (
            <a
              href={`/api/google/auth?memberId=${memberId}&groupSlug=${groupSlug}&tz=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <svg className="size-4" viewBox="0 0 24 24" fill="none">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Import Google Cal
            </a>
          )}
          <button onClick={selectWeek} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            Select week
          </button>
          <button onClick={clearWeek} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            Clear week
          </button>
        </div>
      </div>

      <p className="text-xs text-gray-500">
        Click or drag to mark when you&apos;re <span className="font-semibold text-emerald-600">free</span>.
        {totalSelected > 0 && <span className="ml-2 text-gray-400">{totalSelected} slot{totalSelected !== 1 ? 's' : ''} selected across all weeks.</span>}
      </p>

      {/* Grid */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
        <div
          className="select-none"
          style={{ display: 'grid', gridTemplateColumns: '52px repeat(7, minmax(0, 1fr))', touchAction: 'none' }}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
        >
          {/* Header row */}
          <div className="sticky top-0 z-10 bg-gray-50 border-b border-r border-gray-200 h-12" />
          {weekDates.map((date, i) => {
            const past = isPast(date);
            const isToday = toISODate(date) === toISODate(today);
            return (
              <div
                key={i}
                className={[
                  'sticky top-0 z-10 border-b border-r last:border-r-0 border-gray-200 h-12 flex flex-col items-center justify-center',
                  past ? 'bg-gray-100' : isToday ? 'bg-indigo-50' : 'bg-gray-50',
                ].join(' ')}
              >
                <span className={`text-[10px] font-semibold uppercase tracking-wide ${past ? 'text-gray-400' : isToday ? 'text-indigo-600' : 'text-gray-500'}`}>
                  {DAYS_SHORT[date.getDay()]}
                </span>
                <span className={`text-sm font-bold leading-tight ${past ? 'text-gray-400' : isToday ? 'text-indigo-700' : 'text-gray-800'}`}>
                  {date.getDate()}
                </span>
                <span className={`text-[10px] ${past ? 'text-gray-400' : 'text-gray-500'}`}>
                  {date.toLocaleDateString('en-US', { month: 'short' })}
                </span>
              </div>
            );
          })}

          {/* Time rows */}
          {Array.from({ length: 48 }, (_, slot) => (
            <div key={slot} className="contents">
              <div className="border-b border-r border-gray-100 flex items-center justify-end pr-2 bg-white h-4">
                {slot % 2 === 0 && (
                  <span className="text-[10px] text-gray-400 font-mono">{formatSlot(slot)}</span>
                )}
              </div>
              {weekDates.map((date, dayIdx) => {
                const past = isPast(date);
                const dateStr = toISODate(date);
                const isFree = freeMap.get(dateStr)?.has(slot) ?? false;
                return (
                  <div
                    key={dayIdx}
                    data-date={past ? undefined : dateStr}
                    data-slot={past ? undefined : slot}
                    onMouseDown={past ? undefined : () => handleMouseDown(dateStr, slot)}
                    onMouseEnter={past ? undefined : () => handleMouseEnter(dateStr, slot)}
                    className={[
                      'border-b border-r last:border-r-0 border-gray-100 h-5 sm:h-4 transition-colors',
                      past
                        ? 'bg-gray-100 cursor-not-allowed'
                        : isFree
                        ? 'bg-emerald-400 hover:bg-emerald-500 cursor-pointer'
                        : 'bg-red-200 hover:bg-red-300 cursor-pointer',
                    ].join(' ')}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Save */}
      <div className="flex items-center gap-3 flex-wrap">
        <button
          onClick={save}
          disabled={saving}
          className="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50 transition-colors"
        >
          {saving ? 'Saving…' : 'Save availability'}
        </button>
        {saved && <span className="text-sm text-emerald-600 font-medium">Saved!</span>}
        {error && <span className="text-sm text-red-600">{error}</span>}
        <a href={`/group/${groupSlug}`} className="ml-auto text-xs text-gray-400 underline hover:text-gray-600">
          Back to group heatmap
        </a>
      </div>
    </div>
  );
}
