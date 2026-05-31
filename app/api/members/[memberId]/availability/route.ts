import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';

type SlotInput = { date: string; slot: number };

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ memberId: string }> }
) {
  const { memberId } = await params;
  const { slots }: { slots: SlotInput[] } = await request.json();

  if (!Array.isArray(slots)) {
    return NextResponse.json({ error: 'slots must be an array.' }, { status: 400 });
  }

  const db = createServiceClient();

  // Verify member exists
  const { data: member, error: mErr } = await db
    .from('members')
    .select('id')
    .eq('id', memberId)
    .maybeSingle();

  if (mErr) return NextResponse.json({ error: mErr.message }, { status: 500 });
  if (!member) return NextResponse.json({ error: 'Member not found.' }, { status: 404 });

  // Replace all availability for this member
  const { error: delErr } = await db.from('availability').delete().eq('member_id', memberId);
  if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 });

  if (slots.length > 0) {
    const rows = slots.map(({ date, slot }) => ({ member_id: memberId, date, slot }));
    const { error: insErr } = await db.from('availability').insert(rows);
    if (insErr) return NextResponse.json({ error: insErr.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
