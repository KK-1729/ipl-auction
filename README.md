# IPL Auction

A real-time, multiplayer IPL-style cricket auction app. The host creates a game, uploads a player roster (Excel), and invites friends via a game code. Everyone bids live, with synchronized timers, "ONCE! TWICE! THRICE!" flashes, pool breaks, and unsold revisits — all driven by Convex real-time subscriptions.

## Stack

- **Next.js 16** (App Router, React 19) + **TypeScript**
- **Tailwind CSS v4** + **shadcn/ui**
- **Convex** — real-time backend (queries, mutations, scheduled functions)
- **Clerk** — authentication
- **Jest + React Testing Library** — frontend tests
- **Vitest + convex-test** — backend tests

## Prerequisites

- **Node.js** 18.18+ (or 20+)
- **npm** (or pnpm / yarn / bun)
- A **Convex** account → https://convex.dev
- A **Clerk** account → https://clerk.com

---

## 1. Clone & install

```bash
git clone <your-repo-url> ipl-auction
cd ipl-auction
npm install
```

## 2. Set up Clerk

1. Go to https://dashboard.clerk.com and create a new application.
2. From **API Keys**, copy the **Publishable key** and **Secret key**.
3. Under **JWT Templates**, create a new template named **`convex`** (use the Convex preset). Copy the **Issuer** URL (e.g. `https://picked-mite-67.clerk.accounts.dev`).

## 3. Set up Convex

```bash
npx convex dev
```

This will:
- Prompt you to log in and create a new Convex project
- Generate `.env.local` with `NEXT_PUBLIC_CONVEX_URL` and `CONVEX_DEPLOYMENT`
- Deploy the `convex/` functions and watch for changes

Keep this terminal running — it's your backend dev server.

## 4. Configure environment variables

Edit `.env.local` and add the Clerk values:

```env
# Convex (generated automatically by `npx convex dev`)
CONVEX_DEPLOYMENT=dev:your-deployment-name
NEXT_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud

# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
CLERK_JWT_ISSUER_DOMAIN=https://your-app.clerk.accounts.dev
```

Then set `CLERK_JWT_ISSUER_DOMAIN` in the **Convex dashboard** too (Settings → Environment Variables), since Convex reads this server-side for auth validation:

```
CLERK_JWT_ISSUER_DOMAIN = https://your-app.clerk.accounts.dev
```

## 5. Run the app

In a **second terminal** (keep `npx convex dev` running in the first):

```bash
npm run dev
```

Open http://localhost:3000 — you should see the landing page.

---

## How to play

1. **Sign in** with Clerk (email / Google / etc.).
2. **Create Auction** — configure auction name, max teams, budget per team, bid increment, and minimum players per team.
3. **Upload roster** — use `ipl-auction-2025-roster.xlsx` at the project root, or any Excel file with these columns:
   - `Name`, `Age`, `Role`, `Nationality`, `Base Price` (in Lakhs), plus any stats columns
   - `Role` must be one of: `Batsman`, `Bowler`, `All-Rounder`, `Wicket-Keeper`
4. **Review** and create the game — you get a 5-character game code.
5. **Share the code** with your friends. They join at `/` → paste code → pick team name + logo color.
6. **Host starts the auction** from the lobby. Players are auctioned pool-by-pool (Batsmen → Bowlers → All-Rounders).
7. **Bidding rules**
   - First bid = base price
   - 1 bidder → 8s timer
   - 2 bidders → 20s timer with ONCE!/TWICE!/THRICE! flashes at 17/18/19s
   - No bids within 30s → player goes unsold
   - After each pool, host triggers the next pool
   - At the end, host can optionally revisit unsold players

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Next.js dev server |
| `npx convex dev` | Start Convex backend (run in a separate terminal) |
| `npm run build` | Production build |
| `npm run start` | Run the production build |
| `npm run lint` | Lint the codebase |
| `npm run test` | Run frontend (Jest) tests |
| `npm run test:backend` | Run Convex (Vitest) tests |
| `npm run test:all` | Run both test suites |

---

## Project structure

```
ipl-auction/
├── convex/                  # Convex backend
│   ├── schema.ts            # DB tables
│   ├── games.ts             # createGame, getGame, getGameByCode
│   ├── teams.ts             # joinGame, getTeams, getMyTeam
│   ├── auction.ts           # startAuction, placeBid, timers, pool transitions
│   ├── auth.config.ts       # Clerk JWT validation
│   └── __tests__/           # Vitest backend tests
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── page.tsx         # Landing (create / join)
│   │   ├── create/          # Multi-step game creation
│   │   ├── join/[gameId]/   # Join screen
│   │   ├── lobby/[gameId]/  # Waiting room
│   │   └── game/[gameId]/   # Auction room + results
│   ├── components/ui/       # shadcn components
│   ├── lib/                 # types, utils, parsing helpers
│   └── __tests__/           # Jest frontend tests
├── ipl-auction-2025-roster.xlsx  # Sample roster
└── .env.local               # Environment variables (not committed)
```

---

## Troubleshooting

- **`CLERK_JWT_ISSUER_DOMAIN not set`** — set it both in `.env.local` *and* in the Convex dashboard's Environment Variables.
- **Auth not working in Convex** — confirm the Clerk JWT template is named exactly `convex` and that `convex/auth.config.ts` references the correct issuer.
- **`npx convex dev` errors on first run** — make sure you're logged in (`npx convex login`) and have network access.
- **Middleware deprecation warning** — the file is named `src/proxy.ts` (Next.js 16 rename). Don't recreate it as `middleware.ts`.
- **`npm` not found on macOS** — if node is installed at `/usr/local/bin`, run `export PATH="$PATH:/usr/local/bin"`.

---

## Deployment

1. Push to GitHub.
2. Deploy the frontend to **Vercel** — add all `.env.local` variables to Vercel's project settings.
3. Promote the Convex deployment to production: `npx convex deploy` and copy the production `NEXT_PUBLIC_CONVEX_URL` to Vercel.
4. Update Clerk's **Allowed origins** and JWT issuer for your production domain.
