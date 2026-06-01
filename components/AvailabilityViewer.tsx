'use client';

import { useState } from 'react';
import {
  DAYS_SHORT, formatSlot, formatDateShort,
  getWeekStart, getWeekDates, toISODate,
} from '@/lib/utils';

interface Props {
  slots: { date: string; slot: number }[];
}

export default function AvailabilityViewer({ slots }: Props) {
  const thisWeek = getWeekStart();
  const [weekStart, setWeekStart] = useState<Date>(thisWeek);

  const weekDates = getWeekDates(weekStart);
  const isCurrentWeek = weekStart.getTime() === thisWeek.getTime();

  const freeSet = new Set(slots.map(({ date, slot }) => `${date}:${slot}`));

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isPast = (date: Date) => date < today;

  const prevWeek = () => setWeekStart(prev => {
    const d = new Date(prev); d.setDate(d.getDate() - 7);
    return d < thisWeek ? thisWeek : d;
  });
  const nextWeek = () => setWeekStart(prev => {
    const d = new Date(prev); d.setDate(d.getDate() + 7); return d;
  });

  // Find weeks that have any free slots so we can tell the user
  const weeksWithData = new Set(slots.map(({ date }) => {
    const d = new Date(date + 'T00:00:00');
    const sun = new Date(d); sun.setDate(d.getDate() - d.getDay()); sun.setHours(0,0,0,0);
    return sun.getTime();
  }));

  const hasDataThisWeek = weekDates.some(d => freeSet.size > 0 &&
    slots.some(s => s.date === toISODate(d))
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Week navigation */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={prevWeek}
          disabled={isCurrentWeek}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >←</button>
        <span className="text-sm font-semibold text-gray-800 min-w-48 text-center">
          {formatDateShort(weekDates[0])} – {formatDateShort(weekDates[6])}, {weekDates[0].getFullYear()}
        </span>
        <button
          onClick={nextWeek}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >→</button>
        {weeksWithData.size > 0 && !hasDataThisWeek && (
          <span className="text-xs text-gray-400 ml-2">No availability set for this week</span>
        )}
      </div>

      {slots.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-400">
          No availability submitted yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
          <div
            className="select-none"
            style={{ display: 'grid', gridTemplateColumns: '52px repeat(7, minmax(0, 1fr))' }}
          >
            {/* Header */}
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

            {/* Rows */}
            {Array.from({ length: 48 }, (_, slot) => (
              <div key={slot} className="contents">
                <div className="border-b border-r border-gray-100 flex items-center justify-end pr-2 bg-white h-5 sm:h-4">
                  {slot % 2 === 0 && (
                    <span className="text-[10px] text-gray-400 font-mono">{formatSlot(slot)}</span>
                  )}
                </div>
                {weekDates.map((date, dayIdx) => {
                  const past = isPast(date);
                  const dateStr = toISODate(date);
                  const isFree = freeSet.has(`${dateStr}:${slot}`);
                  return (
                    <div
                      key={dayIdx}
                      className={[
                        'border-b border-r last:border-r-0 border-gray-100 h-5 sm:h-4',
                        past ? 'bg-gray-100' : isFree ? 'bg-emerald-400' : 'bg-white',
                      ].join(' ')}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-3 text-xs text-gray-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-sm bg-emerald-400 inline-block" /> Free
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-sm bg-white border border-gray-200 inline-block" /> Busy / not set
        </span>
      </div>
    </div>
  );
}
