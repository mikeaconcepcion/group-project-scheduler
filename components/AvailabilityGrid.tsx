'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { DAYS_SHORT, formatSlot, slotKey } from '@/lib/utils';

interface Props {
  memberId: string;
  groupSlug: string;
  initialSlots?: { day: number; slot: number }[];
  gcalSuccess?: boolean;
  gcalConfigured?: boolean;
}

export default function AvailabilityGrid({
  memberId,
  groupSlug,
  initialSlots = [],
  gcalSuccess = false,
  gcalConfigured = false,
}: Props) {
  const [free, setFree] = useState<Set<string>>(
    () => new Set(initialSlots.map(({ day, slot }) => slotKey(day, slot)))
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  // Drag-paint state
  const dragMode = useRef<'add' | 'remove' | null>(null);
  const isDragging = useRef(false);

  const toggle = useCallback((day: number, slot: number, mode: 'add' | 'remove') => {
    const key = slotKey(day, slot);
    setFree(prev => {
      const next = new Set(prev);
      mode === 'add' ? next.add(key) : next.delete(key);
      return next;
    });
  }, []);

  const handleMouseDown = (day: number, slot: number) => {
    const key = slotKey(day, slot);
    dragMode.current = free.has(key) ? 'remove' : 'add';
    isDragging.current = true;
    toggle(day, slot, dragMode.current);
  };

  const handleMouseEnter = (day: number, slot: number) => {
    if (isDragging.current && dragMode.current) {
      toggle(day, slot, dragMode.current);
    }
  };

  useEffect(() => {
    const up = () => { isDragging.current = false; dragMode.current = null; };
    window.addEventListener('mouseup', up);
    return () => window.removeEventListener('mouseup', up);
  }, []);

  const save = async () => {
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      const slots = Array.from(free).map(key => {
        const [d, s] = key.split('-').map(Number);
        return { day: d, slot: s };
      });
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

  const selectAll = () => {
    const all = new Set<string>();
    for (let d = 0; d < 7; d++) for (let s = 0; s < 48; s++) all.add(slotKey(d, s));
    setFree(all);
  };

  const clearAll = () => setFree(new Set());

  return (
    <div className="flex flex-col gap-4">
      {gcalSuccess && (
        <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800">
          Google Calendar imported successfully! Review and adjust below, then save.
        </div>
      )}

      {/* Action bar */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-gray-500 mr-auto">
          Click or drag cells to mark when you&apos;re <span className="font-semibold text-emerald-600">free</span>
        </span>
        {gcalConfigured && (
          <a
            href={`/api/google/auth?memberId=${memberId}&groupSlug=${groupSlug}`}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 transition-colors"
          >
            <svg className="size-4" viewBox="0 0 24 24" fill="none">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Import from Google Calendar
          </a>
        )}
        <button
          onClick={selectAll}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Select all
        </button>
        <button
          onClick={clearAll}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Clear all
        </button>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
        <div
          className="select-none"
          style={{ display: 'grid', gridTemplateColumns: '52px repeat(7, minmax(0, 1fr))' }}
        >
          {/* Header row */}
          <div className="sticky top-0 z-10 bg-gray-50 border-b border-r border-gray-200 h-9" />
          {DAYS_SHORT.map(d => (
            <div
              key={d}
              className="sticky top-0 z-10 bg-gray-50 border-b border-r last:border-r-0 border-gray-200 h-9 flex items-center justify-center text-xs font-semibold text-gray-600"
            >
              {d}
            </div>
          ))}

          {/* Time rows */}
          {Array.from({ length: 48 }, (_, slot) => (
            <div key={slot} className="contents">
              <div className="border-b border-r border-gray-100 flex items-center justify-end pr-2 bg-white">
                {slot % 2 === 0 && (
                  <span className="text-[10px] text-gray-400 font-mono">{formatSlot(slot)}</span>
                )}
              </div>
              {Array.from({ length: 7 }, (_, day) => {
                const key = slotKey(day, slot);
                const isFree = free.has(key);
                return (
                  <div
                    key={day}
                    onMouseDown={() => handleMouseDown(day, slot)}
                    onMouseEnter={() => handleMouseEnter(day, slot)}
                    className={[
                      'border-b border-r last:border-r-0 border-gray-100 h-4 cursor-pointer transition-colors',
                      isFree
                        ? 'bg-emerald-400 hover:bg-emerald-500'
                        : 'bg-white hover:bg-emerald-100',
                    ].join(' ')}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Save */}
      <div className="flex items-center gap-3">
        <button
          onClick={save}
          disabled={saving}
          className="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50 transition-colors"
        >
          {saving ? 'Saving…' : 'Save availability'}
        </button>
        {saved && (
          <span className="text-sm text-emerald-600 font-medium">Saved!</span>
        )}
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>

      <p className="text-xs text-gray-400">
        After saving, <a href={`/group/${groupSlug}`} className="underline hover:text-gray-600">return to the group page</a> to see the heatmap.
      </p>
    </div>
  );
}
