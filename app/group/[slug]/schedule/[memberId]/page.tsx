import { notFound } from 'next/navigation';
import AvailabilityGrid from '@/components/AvailabilityGrid';
import { createServiceClient } from '@/lib/supabase';

interface Props {
  params: Promise<{ slug: string; memberId: string }>;
  searchParams: Promise<{ gcal?: string; error?: string; tz?: string }>;
}

export default async function SchedulePage({ params, searchParams }: Props) {
  const { slug, memberId } = await params;
  const { gcal, error: qError, tz } = await searchParams;

  const db = createServiceClient();

  const { data: member } = await db
    .from('members')
    .select('*, group:group_id(name, slug), availability(*)')
    .eq('id', memberId)
    .maybeSingle();

  if (!member) notFound();

  // Verify member belongs to the right group
  const group = member.group as { name: string; slug: string } | null;
  if (!group || group.slug !== slug) notFound();

  const gcalConfigured = !!(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  );

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 flex flex-col gap-6">
      <div>
        <a
          href={`/group/${slug}`}
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 transition-colors mb-4"
        >
          <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back to {group.name}
        </a>
        <h1 className="text-2xl font-bold text-gray-900">
          Set your availability
          <span className="ml-2 text-indigo-600">{member.name}</span>
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Mark the 30-minute blocks when you&apos;re <strong>free</strong> (Sunday to Saturday, 24-hour time).
        </p>
      </div>

      {qError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
          {qError === 'token_exchange_failed' && 'Google Calendar authorisation failed. Please try again.'}
          {qError === 'freebusy_failed' && 'Could not fetch your Google Calendar data. Please try again or set availability manually.'}
          {!['token_exchange_failed', 'freebusy_failed'].includes(qError) && 'Something went wrong. Please try again.'}
        </div>
      )}

      <div className="rounded-2xl bg-white border border-gray-200 shadow-sm p-6">
        <AvailabilityGrid
          memberId={memberId}
          groupSlug={slug}
          initialSlots={member.availability as { date: string; slot: number }[]}
          gcalSuccess={gcal === 'success'}
          gcalTimezone={tz}
          gcalConfigured={gcalConfigured}
        />
      </div>
    </div>
  );
}
