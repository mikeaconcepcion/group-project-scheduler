import { notFound } from 'next/navigation';
import { createServiceClient } from '@/lib/supabase';
import AvailabilityViewer from '@/components/AvailabilityViewer';

interface Props {
  params: Promise<{ slug: string; memberId: string }>;
}

export default async function MemberViewPage({ params }: Props) {
  const { slug, memberId } = await params;
  const db = createServiceClient();

  const { data: member } = await db
    .from('members')
    .select('*, group:group_id(name, slug), availability(*)')
    .eq('id', memberId)
    .maybeSingle();

  if (!member) notFound();

  const group = member.group as { name: string; slug: string } | null;
  if (!group || group.slug !== slug) notFound();

  const slots = member.availability as { date: string; slot: number }[];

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
          {member.name}&apos;s availability
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          {slots.length} free slot{slots.length !== 1 ? 's' : ''} submitted
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-gray-200 shadow-sm p-6">
        <AvailabilityViewer slots={slots} />
      </div>
    </div>
  );
}
