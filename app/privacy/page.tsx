export default function PrivacyPolicy() {
  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-12">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Privacy Policy</h1>
      <p className="text-sm text-gray-400 mb-8">Last updated: May 2026</p>

      <div className="prose prose-sm text-gray-700 flex flex-col gap-6">

        <section>
          <h2 className="text-base font-semibold text-gray-900 mb-2">What this app does</h2>
          <p>
            Group Project Scheduler helps groups find a common meeting time. Members join a group
            via a shared link, mark when they are free, and a heatmap shows the best overlap.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-gray-900 mb-2">What data we collect</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>The name you enter when joining a group.</li>
            <li>The free/busy time slots you select or import.</li>
          </ul>
          <p className="mt-2">
            No account, email address, or password is required to use this app.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-gray-900 mb-2">Google Calendar integration</h2>
          <p>
            If you choose to connect your Google Calendar, this app requests read-only access
            (<code className="bg-gray-100 px-1 rounded text-xs">calendar.readonly</code>) solely to
            determine which time slots you are free or busy. Specifically:
          </p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li>We query your calendar&apos;s free/busy times for the next 4 weeks.</li>
            <li>We <strong>never</strong> read, store, or transmit event titles, descriptions, attendees, or any other event details.</li>
            <li>We <strong>never</strong> create, modify, or delete any calendar events.</li>
            <li>Your Google access token is used only during the import request and is not stored.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-semibold text-gray-900 mb-2">How data is stored</h2>
          <p>
            Group names, member names, and free/busy slot selections are stored in a secure
            database (Supabase) hosted in the United States. Data is associated with a randomly
            generated group link and is not linked to any personal identity.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-gray-900 mb-2">Who can see your data</h2>
          <p>
            Anyone with your group&apos;s unique link can see the names and availability of all
            members in that group. Groups are completely isolated — no one can see or access another
            group&apos;s data.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-gray-900 mb-2">Data retention</h2>
          <p>
            Group and availability data is retained indefinitely until deleted. If you would like
            your data removed, contact us at the email below.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-gray-900 mb-2">Third-party services</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Supabase</strong> — database hosting</li>
            <li><strong>Vercel</strong> — app hosting</li>
            <li><strong>Google OAuth</strong> — optional calendar access</li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-semibold text-gray-900 mb-2">Contact</h2>
          <p>
            Questions? Email{' '}
            <a href="mailto:mikeaconcepcion@gmail.com" className="text-indigo-600 hover:underline">
              mikeaconcepcion@gmail.com
            </a>
          </p>
        </section>

      </div>
    </div>
  );
}
