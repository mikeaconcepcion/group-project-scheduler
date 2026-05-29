'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to create group.');
      const group = await res.json();
      router.push(`/group/${group.slug}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 sm:px-6 py-20">
      <div className="text-center mb-10">
        <div className="inline-flex size-16 items-center justify-center rounded-2xl bg-indigo-100 mb-4">
          <svg className="size-8 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Group Project Scheduler</h1>
        <p className="mt-3 text-gray-500 text-base leading-relaxed">
          Create a group, share the link, and instantly see when everyone&apos;s free.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-gray-200 shadow-sm p-8">
        <form onSubmit={create} className="flex flex-col gap-4">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1.5">
              Group name
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. CS 101 Project Team"
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              autoFocus
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading || !name.trim()}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Creating…' : 'Create group →'}
          </button>
        </form>
      </div>

      <div className="mt-12 grid grid-cols-3 gap-6 text-center">
        {[
          { n: '1', title: 'Create', desc: "Name your group and get a shareable link" },
          { n: '2', title: 'Invite', desc: "Members join and mark when they're free" },
          { n: '3', title: 'Schedule', desc: 'See the heatmap and pick the best time' },
        ].map(({ n, title, desc }) => (
          <div key={n} className="flex flex-col items-center gap-2">
            <div className="size-8 rounded-full bg-indigo-100 text-indigo-600 text-sm font-bold flex items-center justify-center">
              {n}
            </div>
            <div className="text-sm font-semibold text-gray-700">{title}</div>
            <div className="text-xs text-gray-400 leading-relaxed">{desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
