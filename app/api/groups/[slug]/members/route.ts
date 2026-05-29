import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const { name } = await request.json();

  if (!name?.trim()) {
    return NextResponse.json({ error: 'Name is required.' }, { status: 400 });
  }

  const db = createServiceClient();

  const { data: group, error: gErr } = await db
    .from('groups')
    .select('id')
    .eq('slug', slug)
    .maybeSingle();

  if (gErr) return NextResponse.json({ error: gErr.message }, { status: 500 });
  if (!group) return NextResponse.json({ error: 'Group not found.' }, { status: 404 });

  const { data: member, error: mErr } = await db
    .from('members')
    .insert({ group_id: group.id, name: name.trim() })
    .select()
    .single();

  if (mErr) return NextResponse.json({ error: mErr.message }, { status: 500 });

  return NextResponse.json(member, { status: 201 });
}
