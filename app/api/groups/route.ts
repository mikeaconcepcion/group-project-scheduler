import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';

function randomSlug(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(5)))
    .map(b => b.toString(36).padStart(2, '0'))
    .join('')
    .slice(0, 8);
}

export async function POST(request: Request) {
  const { name } = await request.json();

  if (!name?.trim()) {
    return NextResponse.json({ error: 'Group name is required.' }, { status: 400 });
  }

  const db = createServiceClient();
  let slug = randomSlug();

  // Collision retry (extremely unlikely but safe)
  for (let i = 0; i < 5; i++) {
    const { data: existing } = await db.from('groups').select('id').eq('slug', slug).maybeSingle();
    if (!existing) break;
    slug = randomSlug();
  }

  const { data, error } = await db
    .from('groups')
    .insert({ name: name.trim(), slug })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data, { status: 201 });
}
