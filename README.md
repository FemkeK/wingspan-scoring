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
2. In the Supabase Studio SQL editor, paste and run the contents of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql). Then do the same, in order, with [`0002_starting_player.sql`](supabase/migrations/0002_starting_player.sql) and [`0003_client_id.sql`](supabase/migrations/0003_client_id.sql). Together they create the tables, row-level security policies, and the helper functions/view the app relies on.
3. **Restrict sign-up to your friend group** (important — by default anyone with the app URL could self-register and get full read/write access):
   - Go to **Authentication → Sign In / Providers** and disable public sign-ups.
   - Add each friend yourself, see [Giving someone access](#giving-someone-access).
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

Open [http://localhost:3000](http://localhost:3000) and log in.

### Giving someone access

Everyone who can log in sees and can change all games.

1. In Supabase: **Authentication → Users → Add user → Create new user**. Enter their email and a temporary password, and tick **Auto Confirm User**.
2. Send them the app's address and the temporary password.
3. They log in and choose their own password under **Account**.

Keep **Allow new users to sign up** switched off (**Authentication → Sign In / Providers**). The login-link option only works for addresses in your Supabase team unless you configure your own mail service (SMTP).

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

**Offline behavior:**
- Open the app at least once while connected and logged in. The device then keeps a copy of the last 200 games and the players.
- Without a connection the app shows its offline view (`/offline`): browse those games, see player totals, and log a new game. Editing games, managing players and the full statistics need a connection.
- A game logged offline is stored on the device and sent automatically once there is a connection. The banner shows what is waiting, why something was refused, and lets you retry or discard it.
- Logging out removes the offline copy from the device. Games that are still waiting stay.
- iOS can remove stored data of an app that has not been opened for a while, so send waiting games soon.
- If this app is ever turned into a real native App Store/Play Store app, this PWA foundation (manifest + service worker, no framework lock-in) can be wrapped almost as-is with a tool like [Capacitor](https://capacitorjs.com/) or [PWABuilder](https://www.pwabuilder.com/) rather than needing a rewrite.

## Things to know

- **Supabase free projects auto-pause** after ~7 days of inactivity. The workflow [`keep-supabase-awake.yml`](.github/workflows/keep-supabase-awake.yml) prevents that: add the repository secrets `SUPABASE_URL` and `SUPABASE_ANON_KEY` on GitHub. It only runs once it is on `main`, and GitHub switches it off after 60 days without commits. A paused project can be resumed from the Supabase dashboard.
- **No automatic backups** on the free tier. Download one now and then from the dashboard page of the app ("Back-up"): CSV for a spreadsheet, JSON with the complete tables.
- Run the unit tests with `npm test`.
- The app doesn't calculate Wingspan scores from raw game state — you enter the already-computed point totals per category per player, same as the paper score sheets.
- To regenerate `lib/types/database.ts` from the live schema instead of the hand-maintained version, link the Supabase CLI and run `npx supabase gen types typescript --linked > lib/types/database.ts`.
