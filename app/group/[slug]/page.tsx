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
  const [showReturning, setShowReturning] = useState(false);
  const [myMemberId, setMyMemberId] = useState<string | null>(null);
  const [showManage, setShowManage] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setMyMemberId(localStorage.getItem(`member:${slug}`));
  }, [slug]);

  const load = useCallback(async () => {
    const res = await fetch(`/api/groups/${slug}`);
    if (!res.ok) { setError('Group not found.'); return; }
    setGroup(await res.json());
  }, [slug]);

  useEffect(() => { load(); }, [load]);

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
      localStorage.setItem(`member:${slug}`, member.id);
      router.push(`/group/${slug}/schedule/${member.id}`);
    } catch (e) {
      setJoinError(e instanceof Error ? e.message : 'Failed to join.');
      setJoining(false);
    }
  };

  const claimMember = (memberId: string) => {
    localStorage.setItem(`member:${slug}`, memberId);
    router.push(`/group/${slug}/schedule/${memberId}`);
  };

  const deleteMember = async (memberId: string) => {
    setDeletingId(memberId);
    try {
      await fetch(`/api/members/${memberId}`, { method: 'DELETE' });
      // If we deleted ourselves, clear localStorage
      if (localStorage.getItem(`member:${slug}`) === memberId) {
        localStorage.removeItem(`member:${slug}`);
        setMyMemberId(null);
      }
      await load();
    } finally {
      setDeletingId(null);
    }
  };

  const myMember = group?.members.find(m => m.id === myMemberId);
  const otherMembers = group?.members.filter(m => m.id !== myMemberId) ?? [];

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
          </p>
          {group.members.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {group.members.map(m => (
                <a
                  key={m.id}
                  href={`/group/${slug}/member/${m.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 hover:bg-indigo-100 hover:text-indigo-700 px-3 py-1 text-xs font-medium text-gray-700 transition-colors"
                >
                  <span className="size-1.5 rounded-full bg-emerald-400 inline-block" />
                  {m.name}
                </a>
              ))}
            </div>
          )}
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
            <button
              onClick={() => { localStorage.removeItem(`member:${slug}`); setMyMemberId(null); }}
              className="text-xs text-gray-400 hover:text-gray-600 underline ml-auto"
            >
              Not you?
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* New member form */}
            {!showReturning ? (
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
            ) : null}

            {/* Returning member picker */}
            {otherMembers.length > 0 && (
              <div>
                {!showReturning ? (
                  <button
                    onClick={() => setShowReturning(true)}
                    className="text-sm text-indigo-600 hover:underline"
                  >
                    Already in this group? Click here
                  </button>
                ) : (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-700">Who are you?</p>
                      <button
                        onClick={() => setShowReturning(false)}
                        className="text-xs text-gray-400 hover:text-gray-600 underline"
                      >
                        I&apos;m new
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {otherMembers.map(m => (
                        <button
                          key={m.id}
                          onClick={() => claimMember(m.id)}
                          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                        >
                          {m.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Manage members */}
      <div>
        <button
          onClick={() => setShowManage(v => !v)}
          className="text-sm text-gray-500 hover:text-gray-700 underline"
        >
          {showManage ? 'Hide' : 'Manage members'}
        </button>

        {showManage && (
          <div className="mt-3 rounded-2xl bg-white border border-gray-200 shadow-sm p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Members</h3>
            {group.members.length === 0 ? (
              <p className="text-sm text-gray-400">No members yet.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {group.members.map(m => (
                  <li key={m.id} className="flex items-center justify-between gap-3">
                    <div>
                      <span className="text-sm font-medium text-gray-800">{m.name}</span>
                      <span className="ml-2 text-xs text-gray-400">
                        {m.availability.length} slot{m.availability.length !== 1 ? 's' : ''}
                      </span>
                      {m.id === myMemberId && (
                        <span className="ml-2 text-xs text-indigo-500 font-medium">you</span>
                      )}
                    </div>
                    <button
                      onClick={() => deleteMember(m.id)}
                      disabled={deletingId === m.id}
                      className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-40 transition-colors"
                    >
                      {deletingId === m.id ? 'Removing…' : 'Remove'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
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
