import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';
import { isoToSlot, getWeekStart } from '@/lib/utils';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const stateB64 = searchParams.get('state');

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

  if (!code || !stateB64) {
    return NextResponse.redirect(`${baseUrl}?error=google_auth_failed`);
  }

  let memberId: string, groupSlug: string;
  try {
    ({ memberId, groupSlug } = JSON.parse(Buffer.from(stateB64, 'base64url').toString()));
  } catch {
    return NextResponse.redirect(`${baseUrl}?error=invalid_state`);
  }

  const redirectUri = `${baseUrl}/api/google/callback`;

  // Exchange code for tokens
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(
      `${baseUrl}/group/${groupSlug}/schedule/${memberId}?error=token_exchange_failed`
    );
  }

  const { access_token } = await tokenRes.json();

  // Query free/busy for the next Sun-Sat week (UTC)
  const weekStart = getWeekStart(new Date());
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const fbRes = await fetch('https://www.googleapis.com/calendar/v3/freeBusy', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      timeMin: weekStart.toISOString(),
      timeMax: weekEnd.toISOString(),
      items: [{ id: 'primary' }],
    }),
  });

  if (!fbRes.ok) {
    return NextResponse.redirect(
      `${baseUrl}/group/${groupSlug}/schedule/${memberId}?error=freebusy_failed`
    );
  }

  const fbData = await fbRes.json();
  const busyBlocks: { start: string; end: string }[] =
    fbData.calendars?.primary?.busy ?? [];

  // Build a set of ALL 336 slots (7 days × 48)
  const freeSlots = new Set<string>();
  for (let d = 0; d < 7; d++) {
    for (let s = 0; s < 48; s++) {
      freeSlots.add(`${d}-${s}`);
    }
  }

  // Remove busy slots
  for (const { start, end } of busyBlocks) {
    let cur = new Date(start);
    const finish = new Date(end);
    while (cur < finish) {
      const { day, slot } = isoToSlot(cur.toISOString());
      freeSlots.delete(`${day}-${slot}`);
      cur = new Date(cur.getTime() + 30 * 60 * 1000);
    }
  }

  // Persist availability
  const db = createServiceClient();
  await db.from('availability').delete().eq('member_id', memberId);

  const rows = Array.from(freeSlots).map(key => {
    const [d, s] = key.split('-').map(Number);
    return { member_id: memberId, day: d, slot: s };
  });

  if (rows.length > 0) {
    await db.from('availability').insert(rows);
  }

  return NextResponse.redirect(
    `${baseUrl}/group/${groupSlug}/schedule/${memberId}?gcal=success`
  );
}
