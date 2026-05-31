import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ memberId: string }> }
) {
  const { memberId } = await params;
  const db = createServiceClient();

  const { error } = await db.from('members').delete().eq('id', memberId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
