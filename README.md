# Group Project Scheduler

A web app for finding the best meeting time across a group. Members join via a unique shareable link, mark their weekly availability (or import it from Google Calendar), and a live red-to-green heatmap shows when everyone is free.

**Live app:** https://group-project-scheduler.vercel.app

---

## Features

- **Instant group creation** — create a group and get a unique shareable URL in seconds
- **No accounts required** — members join by entering their name
- **Calendar grid** — select free time slots on a real date-based Sun–Sat grid in 30-minute increments (24-hour time)
- **Week navigation** — navigate forward through future weeks to fill in multi-week availability
- **Google Calendar import** — connect Google Calendar to auto-fill free slots for the next 4 weeks (free/busy only — no event details are ever read or stored)
- **Timezone-aware** — busy times are converted using your Google Calendar's timezone setting
- **Live heatmap** — red-to-green overlap heatmap updates every 15 seconds as members submit availability
- **Hover tooltips** — hover any cell to see exactly who is free at that time
- **Returning member support** — reclaim your identity on a new device without creating a duplicate
- **Member management** — remove members from a group at any time
- **Group isolation** — groups are completely private; only people with the unique link can access a group

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Database | Supabase (PostgreSQL) |
| Auth | Google OAuth 2.0 (calendar.readonly scope) |
| Deployment | Vercel |

---

## Getting Started

### 1. Clone the repo

```bash
git clone https://github.com/mikeaconcepcion/group-project-scheduler.git
cd group-project-scheduler
npm install
```

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Run `supabase/schema.sql` in the Supabase SQL Editor
3. Copy your project URL and API keys

### 3. Configure environment variables

```bash
cp .env.local.example .env.local
```

Fill in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Optional — enables Google Calendar import
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

### 4. Google Calendar setup (optional)

1. Go to [Google Cloud Console](https://console.cloud.google.com) → APIs & Services → Credentials
2. Create an OAuth 2.0 Client ID (Web application)
3. Add authorised redirect URI: `http://localhost:3000/api/google/callback`
4. Enable the Google Calendar API
5. Add your `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` to `.env.local`

### 5. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Database Schema

```sql
groups       (id, name, slug, created_at)
members      (id, group_id, name, created_at)
availability (id, member_id, date, slot, ...)
```

- `date` — ISO date string (YYYY-MM-DD)
- `slot` — integer 0–47 representing 30-minute increments (0 = 00:00, 47 = 23:30)

Row-level security is enabled. Public reads are allowed; all writes go through the service role key via API routes.

---

## Deployment

The app is deployed on Vercel with Supabase as the database. To deploy your own instance:

```bash
npm install -g vercel
vercel deploy --prod
```

Add the environment variables in the Vercel dashboard or via `vercel env add`.

---

## Privacy

The Google Calendar integration requests `calendar.readonly` scope but only ever calls the free/busy endpoint. No event titles, descriptions, attendees, or other details are accessed or stored. See the [Privacy Policy](https://group-project-scheduler.vercel.app/privacy).
