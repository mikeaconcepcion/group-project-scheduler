'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Heatmap from '@/components/Heatmap';
import CopyLinkButton from '@/components/CopyLinkButton';
import type { GroupWithMembers } from '@/lib/types';

export default function GroupPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();

  const [group, setGroup] = useState<GroupWithMembers | null>(null);
  const [error, setError] = useState('');
  const [joinName, setJoinName] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');

  const load = useCallback(async () => {
    const res = await fetch(`/api/groups/${slug}`);
    if (!res.ok) { setError('Group not found.'); return; }
    setGroup(await res.json());
  }, [slug]);

  useEffect(() => { load(); }, [load]);

  // Auto-refresh every 15 s so the heatmap stays live
  useEffect(() => {
    const t = setInterval(load, 15_000);
    return () => clearInterval(t);
  }, [load]);

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinName.trim()) return;
    setJoining(true);
    setJoinError('');
    try {
      const res = await fetch(`/api/groups/${slug}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: joinName.trim() }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to join.');
      const member = await res.json();
      // Persist memberId so they can return
      localStorage.setItem(`member:${slug}`, member.id);
      router.push(`/group/${slug}/schedule/${member.id}`);
    } catch (e) {
      setJoinError(e instanceof Error ? e.message : 'Failed to join.');
      setJoining(false);
    }
  };

  const myMemberId = typeof window !== 'undefined' ? localStorage.getItem(`member:${slug}`) : null;
  const myMember = group?.members.find(m => m.id === myMemberId);

  if (error) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <p className="text-gray-500">{error}</p>
        <a href="/" className="mt-4 inline-block text-sm text-indigo-600 hover:underline">← Create a new group</a>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 animate-pulse">
        <div className="h-8 w-48 bg-gray-200 rounded mb-4" />
        <div className="h-4 w-96 bg-gray-200 rounded" />
      </div>
    );
  }

  const shareUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/group/${slug}`
    : `/group/${slug}`;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 flex flex-col gap-8">

      {/* Header */}
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-gray-900 truncate">{group.name}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {group.members.length} member{group.members.length !== 1 ? 's' : ''}
            {group.members.length > 0 && ` · ${group.members.map(m => m.name).join(', ')}`}
          </p>
        </div>
        <CopyLinkButton url={shareUrl} />
      </div>

      {/* Join / my availability */}
      <div className="rounded-2xl bg-white border border-gray-200 shadow-sm p-6">
        {myMember ? (
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <p className="text-sm font-medium text-gray-700">
                You joined as <span className="font-semibold text-indigo-600">{myMember.name}</span>
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {myMember.availability.length} slot{myMember.availability.length !== 1 ? 's' : ''} saved
              </p>
            </div>
            <a
              href={`/group/${slug}/schedule/${myMember.id}`}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
            >
              Edit my availability
            </a>
          </div>
        ) : (
          <form onSubmit={join} className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-48">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Join this group
              </label>
              <input
                type="text"
                value={joinName}
                onChange={e => setJoinName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                autoFocus
              />
              {joinError && <p className="mt-1 text-xs text-red-600">{joinError}</p>}
            </div>
            <button
              type="submit"
              disabled={joining || !joinName.trim()}
              className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {joining ? 'Joining…' : 'Join & set availability →'}
            </button>
          </form>
        )}
      </div>

      {/* Heatmap */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Availability heatmap</h2>
        <Heatmap members={group.members} />
      </div>
    </div>
  );
}
