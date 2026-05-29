import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const db = createServiceClient();

  const { data: group, error: gErr } = await db
    .from('groups')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (gErr) return NextResponse.json({ error: gErr.message }, { status: 500 });
  if (!group) return NextResponse.json({ error: 'Group not found.' }, { status: 404 });

  const { data: members, error: mErr } = await db
    .from('members')
    .select('*, availability(*)')
    .eq('group_id', group.id)
    .order('created_at', { ascending: true });

  if (mErr) return NextResponse.json({ error: mErr.message }, { status: 500 });

  return NextResponse.json({ ...group, members: members ?? [] });
}
