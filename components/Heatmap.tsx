'use client';

import { useState } from 'react';
import { DAYS_SHORT, formatSlot, heatColor, slotKey } from '@/lib/utils';
import type { MemberWithAvailability } from '@/lib/types';

interface Props {
  members: MemberWithAvailability[];
}

export default function Heatmap({ members }: Props) {
  const [tooltip, setTooltip] = useState<{
    day: number;
    slot: number;
    x: number;
    y: number;
  } | null>(null);

  if (members.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-400">
        No members yet. Share the link so people can add their availability.
      </div>
    );
  }

  // Build lookup: "day-slot" → Set of member names
  const freeAt = new Map<string, string[]>();
  for (const member of members) {
    for (const { day, slot } of member.availability) {
      const key = slotKey(day, slot);
      if (!freeAt.has(key)) freeAt.set(key, []);
      freeAt.get(key)!.push(member.name);
    }
  }

  const total = members.length;

  // Tooltip data
  const tooltipNames = tooltip
    ? freeAt.get(slotKey(tooltip.day, tooltip.slot)) ?? []
    : [];

  return (
    <div className="relative">
      {/* Legend */}
      <div className="flex items-center gap-3 mb-3 flex-wrap">
        <span className="text-xs text-gray-500 font-medium">Availability:</span>
        <div className="flex items-center gap-1.5">
          {[0, 0.25, 0.5, 0.75, 1].map(r => (
            <div key={r} className="flex items-center gap-1">
              <div
                className="size-4 rounded-sm"
                style={{ background: heatColor(Math.round(r * total), total) }}
              />
              <span className="text-[10px] text-gray-500">
                {r === 0 ? 'Nobody' : r === 1 ? 'Everyone' : `${Math.round(r * 100)}%`}
              </span>
            </div>
          ))}
        </div>
        <span className="text-xs text-gray-400 ml-auto">{total} member{total !== 1 ? 's' : ''}</span>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
        <div
          className="select-none"
          style={{ display: 'grid', gridTemplateColumns: '52px repeat(7, minmax(0, 1fr))' }}
        >
          {/* Header */}
          <div className="sticky top-0 z-10 bg-gray-50 border-b border-r border-gray-200 h-9" />
          {DAYS_SHORT.map(d => (
            <div
              key={d}
              className="sticky top-0 z-10 bg-gray-50 border-b border-r last:border-r-0 border-gray-200 h-9 flex items-center justify-center text-xs font-semibold text-gray-600"
            >
              {d}
            </div>
          ))}

          {/* Rows */}
          {Array.from({ length: 48 }, (_, slot) => (
            <div key={slot} className="contents">
              <div className="border-b border-r border-gray-100 flex items-center justify-end pr-2 bg-white">
                {slot % 2 === 0 && (
                  <span className="text-[10px] text-gray-400 font-mono">{formatSlot(slot)}</span>
                )}
              </div>
              {Array.from({ length: 7 }, (_, day) => {
                const names = freeAt.get(slotKey(day, slot)) ?? [];
                const color = heatColor(names.length, total);
                return (
                  <div
                    key={day}
                    className="border-b border-r last:border-r-0 border-gray-100 h-4 cursor-default"
                    style={{ background: color }}
                    onMouseEnter={e => {
                      const rect = (e.target as HTMLElement).getBoundingClientRect();
                      setTooltip({ day, slot, x: rect.left + rect.width / 2, y: rect.top });
                    }}
                    onMouseLeave={() => setTooltip(null)}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Tooltip (portal-like, fixed position) */}
      {tooltip && (
        <div
          className="fixed z-50 pointer-events-none"
          style={{ left: tooltip.x, top: tooltip.y - 8, transform: 'translate(-50%, -100%)' }}
        >
          <div className="rounded-lg bg-gray-900 text-white text-xs px-3 py-2 shadow-xl max-w-48">
            <div className="font-semibold mb-1">
              {DAYS_SHORT[tooltip.day]} {formatSlot(tooltip.slot)}
            </div>
            {tooltipNames.length === 0 ? (
              <div className="text-gray-400">Nobody free</div>
            ) : (
              <div>
                <div className="text-emerald-400 mb-0.5">{tooltipNames.length}/{total} free</div>
                <ul className="space-y-0.5">
                  {tooltipNames.map(n => (
                    <li key={n} className="text-gray-200">• {n}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
