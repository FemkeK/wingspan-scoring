# Wingspan Scoring

A shared web app for scoring [Wingspan](https://stonemaiergames.com/games/wingspan/) game nights with friends: bilingual (NL/EN), supports all 4 expansions (Europe, Oceania, Asia, Central & South America) in any combination, tracks players and per-category statistics over time. Built with Next.js, Supabase, and Tailwind — runs entirely on free tiers.

## Stack

- **Next.js** (App Router, TypeScript) — hosted on Vercel (free Hobby tier)
- **Supabase** (Postgres + Auth) — free tier
- **next-intl** for NL/EN, cookie-based (no URL locale prefix)
- **recharts** for stats charts

## One-time setup (required before the app works)

### 1. Create a Supabase project

1. Create a free account/project at [supabase.com](https://supabase.com) (pick an EU region for lower latency).
2. In the Supabase Studio SQL editor, paste and run the contents of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql). This creates the `players`, `games`, `game_scores` tables, row-level security policies, and the helper functions/view the app relies on.
3. **Restrict sign-up to your friend group** (important — by default anyone with the app URL could self-register and get full read/write access):
   - Go to **Authentication → Sign In / Providers** and disable public sign-ups.
   - Go to **Authentication → Users → Invite user** and manually invite each friend's email address.
4. Go to **Authentication → URL Configuration** and set:
   - Site URL: your production URL (once deployed), e.g. `https://your-app.vercel.app`
   - Redirect URLs: add `http://localhost:3000/auth/callback` (for local dev) and `https://your-app.vercel.app/auth/callback` (for production)

### 2. Configure environment variables

Copy `.env.local.example` to `.env.local` and fill in the values from **Project Settings → API** in your Supabase dashboard:

```bash
cp .env.local.example .env.local
```

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

### 3. Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Log in with an invited email — you'll get a magic link.

### 4. Deploy to Vercel (free)

1. Push this repo to GitHub.
2. Create a free Vercel account and import the repo.
3. Add the same two environment variables in the Vercel project settings.
4. Deploy, then update the Supabase Site URL / Redirect URLs (step 1.4 above) to match your real Vercel domain.

## Progressive Web App

The app is installable on both iPhone and Android — same website, same codebase, no App Store/Play Store account needed.

**Install it (must be done against the real deployed HTTPS URL, not `localhost` — iOS in particular won't offer a realistic install/icon check locally):**
- **iOS (Safari):** open the site → Share button → "Add to Home Screen".
- **Android (Chrome):** open the site → menu (⋮) → "Add to Home screen" / "Install app".

Once installed, it opens without browser chrome and uses its own icon (the bird logo).

**Offline behavior (Phase 1):**
- If you log a new game while offline (e.g. right after game night with no wifi), it's saved locally on your device and shows "Opgeslagen — dit potje wordt automatisch verstuurd zodra je weer online bent." It's sent automatically the next time the app detects a connection. A banner at the top of the app shows when you're offline and/or when games are still waiting to sync.
- Every other page (players, game history, stats) currently still needs a live connection to load — if you open the app fully offline, you'll see a friendly "you're offline" page instead of those pages, rather than a browser error.
- **Not built yet (deliberately deferred):** fully browsing existing games/players/stats while offline. That needs a local copy of the data on-device plus a parallel offline-capable view for every page — a meaningfully bigger change than Phase 1, planned as a separate follow-up once Phase 1 has proven itself in real use.
- If this app is ever turned into a real native App Store/Play Store app, this PWA foundation (manifest + service worker, no framework lock-in) can be wrapped almost as-is with a tool like [Capacitor](https://capacitorjs.com/) or [PWABuilder](https://www.pwabuilder.com/) rather than needing a rewrite.

## Things to know

- **Supabase free projects auto-pause** after ~7 days of inactivity — if the app seems down before a game night, just open the Supabase dashboard once to wake it up (takes about a minute).
- **No automatic backups** on the free tier. Score history matters to you — consider an occasional manual export (Supabase Studio → Table Editor → export CSV, or `pg_dump`) as a cheap safety net.
- The app doesn't calculate Wingspan scores from raw game state — you enter the already-computed point totals per category per player, same as the paper score sheets.
- To regenerate `lib/types/database.ts` from the live schema instead of the hand-maintained version, link the Supabase CLI and run `npx supabase gen types typescript --linked > lib/types/database.ts`.
