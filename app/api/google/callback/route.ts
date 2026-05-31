import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';
import { isoToLocalDateSlot, toLocalISODate } from '@/lib/utils';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const stateB64 = searchParams.get('state');

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

  if (!code || !stateB64) {
    return NextResponse.redirect(`${baseUrl}?error=google_auth_failed`);
  }

  let memberId: string, groupSlug: string, tz: string;
  try {
    ({ memberId, groupSlug, tz = 'UTC' } = JSON.parse(
      Buffer.from(stateB64, 'base64url').toString()
    ));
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

  // Fetch the user's Google Calendar timezone — more reliable than browser timezone
  const tzRes = await fetch(
    'https://www.googleapis.com/calendar/v3/users/me/settings/timezone',
    { headers: { Authorization: `Bearer ${access_token}` } }
  );
  if (tzRes.ok) {
    const tzData = await tzRes.json();
    if (tzData.value) tz = tzData.value;
  }

  // Fetch all calendars the user has access to
  const calListRes = await fetch(
    'https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=freeBusyReader',
    { headers: { Authorization: `Bearer ${access_token}` } }
  );
  const calListData = calListRes.ok ? await calListRes.json() : { items: [] };
  const calendarIds: string[] = (calListData.items ?? []).map((c: { id: string }) => c.id);
  if (!calendarIds.includes('primary')) calendarIds.unshift('primary');

  // Query range: today through +28 days (with a 1-day UTC buffer to cover all timezones)
  const now = new Date();
  const rangeStart = new Date(now);
  rangeStart.setUTCHours(0, 0, 0, 0);
  const rangeEnd = new Date(rangeStart);
  rangeEnd.setUTCDate(rangeEnd.getUTCDate() + 29);

  const fbRes = await fetch('https://www.googleapis.com/calendar/v3/freeBusy', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      timeMin: rangeStart.toISOString(),
      timeMax: rangeEnd.toISOString(),
      timeZone: tz,
      items: calendarIds.map(id => ({ id })),
    }),
  });

  if (!fbRes.ok) {
    return NextResponse.redirect(
      `${baseUrl}/group/${groupSlug}/schedule/${memberId}?error=freebusy_failed`
    );
  }

  const fbData = await fbRes.json();
  const busyBlocks: { start: string; end: string }[] = Object.values(
    fbData.calendars ?? {}
  ).flatMap((cal) => (cal as { busy: { start: string; end: string }[] }).busy ?? []);

  // Build free slot set using LOCAL dates (so the grid matches the user's clock)
  const todayLocal = toLocalISODate(now, tz);
  const localDates = new Set<string>();
  for (let i = 0; i < 29; i++) {
    const d = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
    localDates.add(toLocalISODate(d, tz));
  }

  const freeSlots = new Set<string>();
  for (const dateStr of localDates) {
    if (dateStr < todayLocal) continue;
    for (let s = 0; s < 48; s++) {
      freeSlots.add(`${dateStr}:${s}`);
    }
  }

  // Remove busy slots, converting each UTC timestamp to the user's local date+slot
  for (const { start, end } of busyBlocks) {
    let cur = new Date(start);
    const finish = new Date(end);
    while (cur < finish) {
      const { date, slot } = isoToLocalDateSlot(cur.toISOString(), tz);
      freeSlots.delete(`${date}:${slot}`);
      cur = new Date(cur.getTime() + 30 * 60 * 1000);
    }
  }

  // Persist (replace all) availability for this member
  const db = createServiceClient();
  await db.from('availability').delete().eq('member_id', memberId);

  const rows = Array.from(freeSlots).map(key => {
    const colonIdx = key.indexOf(':');
    return {
      member_id: memberId,
      date: key.slice(0, colonIdx),
      slot: Number(key.slice(colonIdx + 1)),
    };
  });

  if (rows.length > 0) {
    await db.from('availability').insert(rows);
  }

  return NextResponse.redirect(
    `${baseUrl}/group/${groupSlug}/schedule/${memberId}?gcal=success&tz=${encodeURIComponent(tz)}`
  );
}
