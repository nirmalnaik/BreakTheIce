# BreakTheIce

A warmer way to network. Discover a gathering, get to know who's going, and arrive with three people on your hello list.

Phase 1 uses Next.js 16.5 App Router, TypeScript, Tailwind, the existing shadcn/Base UI components, and Supabase. There are no additional application dependencies. AI matching and real-time messaging are intentionally reserved for later phases.

## Run locally

```powershell
npm ci
# Only if .env.local doesn't exist yet:
Copy-Item .env.example .env.local
# Fill in the two public Supabase values, then:
npm run dev
```

Open <http://localhost:3000>. The existing `.env.local` is preserved and ignored by Git. Never put a Supabase secret or `service_role` key in a `NEXT_PUBLIC_` variable. This application only needs the project URL and publishable key. Legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is also supported as a fallback.

## Exact Supabase setup

1. Create or open your project at <https://supabase.com/dashboard>. In the project's **Connect** dialog, copy the Project URL and **publishable** key into `.env.local`:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
   ```

2. Open **SQL Editor → New query**. Paste the entire contents of [the migration](supabase/migrations/202612100001_phase_one.sql) and run it **once**. It creates the five tables, indexes, signup profile trigger, column permissions, and all RLS policies in one transaction. It also creates draft profiles for any existing Auth users. If you already manage migrations with the Supabase CLI, link this project and run `supabase db push` instead; don't also run the migration manually.

3. In **Authentication → Sign In / Providers → Email**, enable email/password signup. Keep email confirmation enabled for a normal deployment. For a disposable hackathon project, you can optionally turn off **Confirm email** to make account testing immediate; the app handles both settings.

4. In **Authentication → URL Configuration**, set **Site URL** to `http://localhost:3000`. Add `http://localhost:3000/auth/callback` and `http://localhost:3000/auth/confirm` to **Redirect URLs**. When deploying, replace the Site URL with your actual HTTPS origin and add the corresponding HTTPS callback/confirmation URLs. The Site URL determines where confirmation emails take users.

5. If confirmation is enabled, open **Authentication → Email Templates → Confirm signup** (in dashboard versions with an **Emails** section, find the **Confirm signup** template there). Set the confirmation link in its HTML body to:

   ```html
   <h2>Welcome to BreakTheIce</h2>
   <p>One good hello can change everything.</p>
   <p>
     <a
       href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email"
       >Confirm your email</a
     >
   </p>
   ```

   Save the template. The `/auth/confirm` route verifies the token hash, sets the session cookie, and sends the user to onboarding. `/auth/callback` also supports PKCE code exchange. Both use fixed destinations to prevent open redirects. Configure custom SMTP for sending to arbitrary attendees; Supabase's built-in test email sender has recipient and rate restrictions. See [Supabase SMTP guidance](https://supabase.com/docs/guides/auth/auth-smtp).

6. Add events using **Table Editor → events → Insert row** (or SQL Editor). Required values are `title`, `location`, and `starts_at`; use an ISO timestamp with an explicit offset, such as `2026-12-18T18:00:00-05:00`. `description` is recommended. `category` can be `Tech & startups`, `Design & creative`, or any community label. `cover_style` accepts `coral`, `lilac`, or `sage`; `duration_minutes` defaults to 120. IDs and creation timestamps are automatic. Event creation is admin-only in Phase 1; there is no public event-write policy.

7. Optionally run [supabase/seed.sql](supabase/seed.sql) **separately** to add three clearly labelled `[Demo]` events to your actual project. These have dates relative to when the seed first runs. It is safe to rerun, and creates no fictional user accounts. Skip this step to keep your live database free of sample events.

8. Restart the Next.js process after changing environment variables. For production, set the same two public variables in your hosting environment **before building**, and rebuild after changing them. Do not cache personalized HTML or auth responses in a shared CDN cache.

The SSR clients and Next.js `src/proxy.ts` follow [Supabase's current Next.js SSR guide](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs). Proxy verifies/refreshes the token and preserves the library's cookie and cache headers. Each server client is scoped to its request. Mutations independently authenticate the user, and RLS enforces the same boundaries if someone calls the database API directly.

## Hackathon demo (no Supabase setup needed)

Visit <http://localhost:3000/?demo=1> or choose **Try the demo**. This is an explicit, isolated preview with fictional people and events. It doesn't contact Supabase, create accounts, or write to your database. A persistent **Demo mode** banner labels it; dates are generated in the future and all changes reset on refresh.

A short presentation path:

1. Choose **Count me in** on an event.
2. Select **You're going** to open its attendees.
3. Open a person's profile and choose **Let's connect**.
4. Show the three-person hello goal and **My people** request list.
5. Show **My events**, event category/search/location filters, and the mobile layout.

Connection requests are a Phase 1 foundation. The hello goal measures people you've reached out to or connected with; it does not claim that conversations have happened. Messaging UI, real-time subscriptions, AI matching, and AI introductions are not implemented.

## Privacy and database model

| Table             | Access                                                                                                                                                                                                                                                                                                   |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profiles`        | Completed professional profiles are visible to signed-in members. Draft profiles are visible only to their owner. Only the owner can edit their profile. Emails stay in `auth.users`.                                                                                                                    |
| `events`          | Public discovery; only admins can create/change events.                                                                                                                                                                                                                                                  |
| `event_attendees` | Signed-in members can see RSVPs. Complete your profile to RSVP as yourself to an upcoming event. Only you can remove your RSVP. The primary key prevents duplicates.                                                                                                                                     |
| `connections`     | Only the two participants can read a request. Creating a pending request requires a shared event and completed profiles. Only its recipient can accept/decline it once. Participants and creation time cannot be changed through the API. An unordered unique index prevents duplicate/reverse requests. |
| `messages`        | `conversation_id` references a connection. Only its two participants can read or insert messages, and only after acceptance. A sender must be the authenticated user. Messages cannot be edited, reassigned, or deleted through the public API. No messaging interface exists yet.                       |

Leaving an event does not delete an established connection. Declined requests remain declined and cannot be resubmitted in Phase 1. The attendee list in the UI is shown after joining an event; the database deliberately permits all authenticated members to read public professional profiles and RSVPs, as disclosed during onboarding.

The dashboard displays the next 50 upcoming events and loads member details in a small number of queries. Pagination and private/invite-only events are future work; this initial implementation is sized for a hackathon community.

## Checks

```powershell
npm run lint
npm run typecheck
npm run build
```

The SQL security regression suite uses a temporary, in-memory PostgreSQL database through PGlite. It executes the actual migration unchanged with a minimal local simulation of Supabase's Auth roles and `auth.uid()`; it never touches the connected project. To run without adding application dependencies:

```powershell
npm install --prefix .tmp/validation --no-save --no-package-lock @electric-sql/pglite@0.3.15
node supabase/tests/rls.test.mjs
```

`.tmp` is ignored by Git. The checks cover the signup trigger, draft privacy, profile ownership, RSVP ownership/duplicates, request direction/acceptance, message authorization and spoofing, immutable messages, and the idempotent sample seed. These don't replace a live Supabase integration test: after setup, create two test accounts in separate browser sessions, complete profiles, join the same event, send a request, accept it from the other account, refresh, and verify the state persists. Sign out and verify onboarding redirects to login. Use a third unrelated account to verify it cannot query the other accounts' connection/messages through the API.

No migration has been applied to your hosted Supabase project by this implementation. SQL Editor or CLI access is required for that manual step; the public keys in `.env.local` cannot run DDL.
