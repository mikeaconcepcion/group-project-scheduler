'use client';

import { useState } from 'react';
import {
  DAYS_SHORT, formatSlot, formatDateShort,
  getWeekStart, getWeekDates, toISODate, heatColor,
} from '@/lib/utils';
import type { MemberWithAvailability } from '@/lib/types';

interface Props {
  members: MemberWithAvailability[];
}

export default function Heatmap({ members }: Props) {
  const thisWeek = getWeekStart();
  const [weekStart, setWeekStart] = useState<Date>(thisWeek);
  const [tooltip, setTooltip] = useState<{
    date: string; slot: number; x: number; y: number;
  } | null>(null);

  const weekDates = getWeekDates(weekStart);
  const isCurrentWeek = weekStart.getTime() === thisWeek.getTime();

  const prevWeek = () => setWeekStart(prev => {
    const d = new Date(prev);
    d.setDate(d.getDate() - 7);
    return d < thisWeek ? thisWeek : d;
  });

  const nextWeek = () => setWeekStart(prev => {
    const d = new Date(prev);
    d.setDate(d.getDate() + 7);
    return d;
  });

  if (members.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-400">
        No members yet. Share the link so people can add their availability.
      </div>
    );
  }

  // Build lookup for this week: "YYYY-MM-DD:slot" → [member names]
  const freeAt = new Map<string, string[]>();
  const membersThisWeek = new Set<string>();
  const weekDateStrs = new Set(weekDates.map(toISODate));

  for (const member of members) {
    for (const { date, slot } of member.availability) {
      if (!weekDateStrs.has(date)) continue;
      membersThisWeek.add(member.id);
      const key = `${date}:${slot}`;
      if (!freeAt.has(key)) freeAt.set(key, []);
      freeAt.get(key)!.push(member.name);
    }
  }

  const total = members.length;
  const submittedCount = membersThisWeek.size;

  const tooltipNames = tooltip
    ? freeAt.get(`${tooltip.date}:${tooltip.slot}`) ?? []
    : [];

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <div className="relative flex flex-col gap-3">

      {/* Week nav + legend */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={prevWeek}
          disabled={isCurrentWeek}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          ←
        </button>
        <span className="text-sm font-semibold text-gray-800 min-w-48 text-center">
          {formatDateShort(weekDates[0])} – {formatDateShort(weekDates[6])}, {weekDates[0].getFullYear()}
        </span>
        <button
          onClick={nextWeek}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          →
        </button>

        <div className="ml-auto flex items-center gap-3 flex-wrap">
          <span className="text-xs text-gray-400">
            {submittedCount}/{total} member{total !== 1 ? 's' : ''} submitted this week
          </span>
          <div className="flex items-center gap-1.5">
            {[0, 0.33, 0.66, 1].map(r => (
              <div key={r} className="flex items-center gap-1">
                <div
                  className="size-3 rounded-sm"
                  style={{ background: heatColor(Math.round(r * total), total) }}
                />
                <span className="text-[10px] text-gray-500">
                  {r === 0 ? 'None' : r === 1 ? 'All' : `${Math.round(r * 100)}%`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
        <div
          className="select-none"
          style={{ display: 'grid', gridTemplateColumns: '52px repeat(7, minmax(0, 1fr))' }}
        >
          {/* Header */}
          <div className="sticky top-0 z-10 bg-gray-50 border-b border-r border-gray-200 h-12" />
          {weekDates.map((date, i) => {
            const isToday = toISODate(date) === toISODate(today);
            const isPast = date < today;
            return (
              <div
                key={i}
                className={[
                  'sticky top-0 z-10 border-b border-r last:border-r-0 border-gray-200 h-12 flex flex-col items-center justify-center',
                  isPast ? 'bg-gray-100' : isToday ? 'bg-indigo-50' : 'bg-gray-50',
                ].join(' ')}
              >
                <span className={`text-[10px] font-semibold uppercase tracking-wide ${isPast ? 'text-gray-400' : isToday ? 'text-indigo-600' : 'text-gray-500'}`}>
                  {DAYS_SHORT[date.getDay()]}
                </span>
                <span className={`text-sm font-bold leading-tight ${isPast ? 'text-gray-400' : isToday ? 'text-indigo-700' : 'text-gray-800'}`}>
                  {date.getDate()}
                </span>
                <span className={`text-[10px] ${isPast ? 'text-gray-400' : 'text-gray-500'}`}>
                  {date.toLocaleDateString('en-US', { month: 'short' })}
                </span>
              </div>
            );
          })}

          {/* Rows */}
          {Array.from({ length: 48 }, (_, slot) => (
            <div key={slot} className="contents">
              <div className="border-b border-r border-gray-100 flex items-center justify-end pr-2 bg-white h-4">
                {slot % 2 === 0 && (
                  <span className="text-[10px] text-gray-400 font-mono">{formatSlot(slot)}</span>
                )}
              </div>
              {weekDates.map((date, dayIdx) => {
                const dateStr = toISODate(date);
                const names = freeAt.get(`${dateStr}:${slot}`) ?? [];
                const color = heatColor(names.length, total);
                return (
                  <div
                    key={dayIdx}
                    className="border-b border-r last:border-r-0 border-gray-100 h-5 sm:h-4 cursor-default"
                    style={{ background: color }}
                    onMouseEnter={e => {
                      const rect = (e.target as HTMLElement).getBoundingClientRect();
                      setTooltip({ date: dateStr, slot, x: rect.left + rect.width / 2, y: rect.top });
                    }}
                    onMouseLeave={() => setTooltip(null)}
                    onTouchStart={e => {
                      e.preventDefault();
                      const rect = (e.target as HTMLElement).getBoundingClientRect();
                      setTooltip(prev =>
                        prev?.date === dateStr && prev?.slot === slot
                          ? null
                          : { date: dateStr, slot, x: rect.left + rect.width / 2, y: rect.top }
                      );
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="fixed z-50 pointer-events-none"
          style={{ left: tooltip.x, top: tooltip.y - 8, transform: 'translate(-50%, -100%)' }}
        >
          <div className="rounded-lg bg-gray-900 text-white text-xs px-3 py-2 shadow-xl max-w-52">
            <div className="font-semibold mb-1">
              {(() => {
                const d = new Date(tooltip.date + 'T00:00:00');
                return `${DAYS_SHORT[d.getDay()]} ${formatDateShort(d)} · ${formatSlot(tooltip.slot)}`;
              })()}
            </div>
            {tooltipNames.length === 0 ? (
              <div className="text-gray-400">Nobody free</div>
            ) : (
              <>
                <div className="text-emerald-400 mb-0.5">{tooltipNames.length}/{total} free</div>
                <ul className="space-y-0.5">
                  {tooltipNames.map(n => (
                    <li key={n} className="text-gray-200">• {n}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
