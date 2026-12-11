# BreakTheIce

**Meet before the meetup. Make the first hello easier.**

BreakTheIce is an AI-assisted networking platform that helps people find relevant attendees, start conversations before an event, and arrive with a plan for making meaningful connections.

Built as a 90-minute hackathon prototype at **Supabase Builder Day × Codex Community, Toronto — December 10, 2026**.

![BreakTheIce event discovery and networking dashboard](docs/images/breaktheice.webp)

## The problem

Walking into a networking event full of strangers can be intimidating. Even when you know what you want to achieve, figuring out whom to approach and what to talk about is not always easy.

BreakTheIce shifts the first introduction to before the event. Instead of trying to meet everyone, attendees can focus on three meaningful conversations.

## What you can do

| Feature | Description |
| --- | --- |
| Event discovery | Browse upcoming gatherings, filter events, RSVP and discover attendees. |
| Professional profiles | Share your interests, background, networking goals and public GitHub work. |
| Gemini-powered matching | Get relevant attendee recommendations based on your profile, interests and event-specific goals. |
| Personalized icebreakers | See why a person is a good match, suggested conversation topics and a draft introduction tailored to both attendees. |
| Pre-event messaging | Send a connection request and, once accepted, chat privately before meeting in person using Supabase Realtime. |
| Three-person goal | Build a focused list of people to connect with instead of trying to meet everyone. |
| Personal networking companion | Record private notes, follow-up plans and meaningful in-person conversations. |

## How it works

1. Discover an event and RSVP.
2. Complete your profile and share what you hope to get out of the event.
3. Opt in to Gemini matching to receive attendee recommendations, reasons and conversation starters.
4. Send a connection request and start chatting once the other person accepts.
5. Arrive at the event with familiar faces and ideas for conversations.
6. Record your own notes and follow-ups afterward.

## Architecture

```mermaid
flowchart TD
    U[Attendee] --> UI[Next.js application]
    UI --> AUTH[Supabase Auth]
    UI --> DB[(Supabase PostgreSQL)]
    UI --> API[Server-side matching API]
    API --> DB
    API --> G[Google Gemini API]
    G --> API
    API --> UI
    UI <--> RT[Supabase Realtime]
    RT <--> DB
```

Gemini receives relevant profile and event-intent information from consenting attendees. Recommendations include a match reason, conversation topics and a suggested introduction. Private messages and personal notes are not sent to Gemini.

Connection requests, messaging and personal notes use authenticated database access and row-level security policies. Gemini credentials remain on the server.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js App Router, React, TypeScript |
| UI | Tailwind CSS, shadcn / Base UI, Lucide |
| Database & authentication | Supabase PostgreSQL, Supabase Auth |
| Messaging | Supabase Realtime |
| AI | Google Gemini API |
| Development | OpenAI Codex |

## Getting started

### 1. Clone and install

```bash
git clone https://github.com/nirmalnaik/BreakTheIce.git
cd BreakTheIce
npm ci
```

### 2. Explore the local demo

```bash
npm run dev
```

Open [localhost:3000/?demo=1](http://localhost:3000/?demo=1).

Demo mode uses fictional attendees and events, sample recommendations, and local interactions. It does not send requests to Gemini or write to a live Supabase database. Use it to explore the user experience without setting up external services.

### 3. Configure live integrations

Copy `.env.example` to `.env.local` and populate:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.5-flash
```

Choose a Gemini model available to your API key. Keep `GEMINI_API_KEY` server-only; never commit credentials or put a Supabase secret/service-role key in a public environment variable.

Create a [Supabase project](https://supabase.com/dashboard) and apply **all** migrations in the [supabase/migrations](supabase/migrations) directory in filename order, either through the linked Supabase CLI or the SQL Editor. Do not apply the same migration through both methods.

Configure Supabase Auth:
- Enable email/password sign-in and optionally GitHub OAuth.
- Set the Site URL to `http://localhost:3000` and allow `/auth/callback` and `/auth/confirm` on that origin.
- For GitHub OAuth, configure the provider credentials and Supabase callback URL in GitHub and Supabase.
- If email confirmation is enabled, configure the confirmation template to link to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`.
- Optionally run [supabase/seed.sql](supabase/seed.sql) to create labelled sample events, or create your own events through the Supabase dashboard.

Restart the application after changing environment variables. For live messaging, ensure Realtime is enabled for the messages table according to the migrations.

See [Supabase Auth setup](https://supabase.com/docs/guides/auth), [Supabase Realtime](https://supabase.com/docs/guides/realtime) and [Gemini API documentation](https://ai.google.dev/gemini-api/docs) for provider-specific configuration.

## Project structure

```text
src/
  app/                 Next.js routes, server actions and API endpoints
  components/          Dashboard, attendee matching, chat and networking UI
  lib/                 Supabase clients, Gemini integration and shared logic
supabase/
  migrations/          Database schema and access policies
  seed.sql             Optional demo events
```

## Development checks

```bash
npm run lint
npm run typecheck
npm run build
```

For end-to-end testing, use two separate accounts at the same event to verify recommendations, connection acceptance, messaging and private notes. Live flows require working provider credentials and an up-to-date database schema.

## Project status

This is a hackathon prototype, not a production-ready service. The repository contains the implementation of AI matching, messaging and personal networking features; live operation depends on the configured Supabase and Gemini services. Further work includes end-to-end validation, accessibility and mobile refinements, and production hardening.

## Acknowledgements

Thanks to Supabase and the OpenAI Codex Community for creating a space to experiment, learn and build together.

Built by [Nirmal Naik](https://github.com/nirmalnaik) — building in public, one project at a time.
