# Architecture

High-level overview of the Aegis Cyber Security Institute codebase:
folder structure, data flow, authentication, and key components.

## Big picture

A two-tier app:

- **`client/`** — React 18 SPA (Vite). Marketing site + public catalogue +
  auth pages + user dashboard + an analytics-led admin workspace.
- **`server/`** — Express 4 API. All data lives here; the client has
  **zero bundled content** (no mocks, no fallbacks).
- **`api/index.js`** — thin Vercel serverless wrapper that re-exports the
  same Express app; `vercel.json` rewrites `/api/*` to it and everything
  else to `client/dist/index.html` (SPA fallback).

```
Browser ──► Vite dev server (:5173) ──/api proxy──► Express (:4000)
         ──► or Vercel: static dist + /api → serverless function
                                    │
                                    ▼
                    db.js ──► Postgres (Neon / Docker)  or  in-memory store
```

## Folder structure

```
3js/                        repo root ("aegis_academy")
├── package.json            root scripts: install:all, dev, build, seed
├── vercel.json             Vercel build + rewrites (sin1, api function)
├── api/index.js            Vercel serverless entry → server/src/index.js
├── docker-compose.yml      local postgres:16-alpine for testing
├── AGENTS.md               conventions for agents
├── docs/                   TECH_STACK · ARCHITECTURE · API_AND_DB
│
├── client/
│   ├── index.html          fonts, meta, #root
│   ├── vite.config.js      :5173 + /api proxy → localhost:4000
│   ├── tailwind.config.js  shadcn HSL tokens, fonts, dark-only
│   ├── public/images/      static assets (course covers etc.)
│   └── src/
│       ├── main.jsx        createRoot + StrictMode
│       ├── index.css       CSS vars / Tailwind theme
│       ├── App.jsx         BrowserRouter, Shell (Lenis, chrome, routes)
│       ├── components/
│       │   ├── ui/         shadcn-style primitives (Button, Input, …)
│       │   ├── Scene3D.jsx hero globe + kill-chain simulation (R3F)
│       │   ├── Navbar/Footer/Hero/Services/Academy/Sections/…
│       │   ├── Labs.jsx / FloatingTerminal.jsx / CommandPalette.jsx
│       │   │              → "ops deck" easter-egg UI (custom events)
│       │   ├── Effects.jsx CursorFX, FloatingDock, AlertOverlay
│       │   ├── BootLoader.jsx  boot-sequence loader (skipped on /admin)
│       │   └── motion.jsx  Reveal/Stagger/Counter animation helpers
│       ├── pages/
│       │   ├── HomePage.jsx        marketing landing (all sections)
│       │   ├── ArticlesPage.jsx    /research listing
│       │   ├── ArticlePage.jsx     /articles/:slug
│       │   ├── CoursePage.jsx      /courses/:slug detail
│       │   ├── AuthPages.jsx       /login, /register
│       │   ├── DashboardPage.jsx   /dashboard (protected, enrolments)
│       │   ├── AdminPage.jsx       /admin responsive admin workspace and section navigation
│       │   ├── AdminOverview.jsx   live operational metrics, trends, lead pipeline and activity
│       ├── context/AuthContext.jsx cookie session state (login/logout/me)
│       ├── lib/api.js              fetch client: reads, writes, admin CRUD
│       ├── lib/utils.js            cn(), navigateTo(), aegisEvent()
│       └── data/catalog.js         UI constants only (levels, enums)
│
└── server/
    └── src/
        ├── index.js        Express app: middleware, routes, error handler
        ├── db.js           data layer: pg pool OR in-memory store + schema
        ├── auth.js         scrypt hashing, session/CSRF token helpers
        ├── validate.js     shared input validators for write endpoints
        ├── seedData.js     empty catalogue + categories + defaultSettings
        └── seed.js         `npm run seed` → initDb() only
```

## Request / data flow

1. **Reads** — components call `lib/api.js` fetchers (`fetchCourses`,
   `fetchServices`, `fetchArticles`, `fetchSettings`, `fetchMe`, …) on mount.
   `api.js` hits `/api/*` (Vite proxy in dev, same-origin on Vercel) with
   `credentials: 'include'`. GETs retry once to absorb dev-server boot races.
   Failures return empty data — the UI renders empty states, never mocks.

2. **Writes (public)** — `submitEnrollment`, `submitLead` POST to
   `/api/enrollments` and `/api/leads` (rate-limited, validated server-side).
   No auth required; they return a `{ ref }` confirmation.

3. **Auth** — `AuthContext` calls `fetchMe()` on load to validate the
   `aegis_session` cookie. Login/register POST credentials; the server sets
   two cookies: `aegis_session` (httpOnly, 7 days) and `aegis_csrf`
   (JS-readable). The CSRF token is also returned in the body and stored in
   `localStorage` by `api.js`, then sent as `x-csrf-token` on every mutation.

4. **Admin** — `/admin` renders `AdminPage` **outside** the site shell
   (no Navbar/Footer/Lenis/BootLoader — branched in `App.jsx`). It guards on
   `user.role === 'admin'` and uses `api.admin*` helpers for full CRUD on
   courses, services, articles, enrolments, leads, users, and settings.

5. **Settings propagation** — `fetchSettings()` is cached per session;
   admin edits to announcement/heroStats/testimonials/faqs/contactEmail
   appear on the public site on next load (Navbar strip, Hero stats strip,
   Testimonials, FAQ, Contact email all consume `/api/settings`).

## Authentication model

- **Passwords**: scrypt (`salt:hash`, `crypto.scryptSync`, timing-safe
  compare) — `server/src/auth.js`.
- **Sessions**: random 32-byte token, stored **hashed** (SHA-256) in the
  `sessions` table (or memory map). Cookie `aegis_session` carries the raw
  token; `getSession()` hashes it for lookup. TTL 7 days.
- **CSRF**: per-session random token stored hashed as `csrf_hash`;
  `requireCsrf` middleware compares `hashToken(sent)` on all mutations.
  Sent via `x-csrf-token` header or `aegis_csrf` cookie fallback.
- **Roles**: `users.role` = `user` | `admin`. `requireAdmin` middleware
  gates `/api/admin/*`; the last admin can't be demoted or deleted.
- **Admin bootstrap**: `ensureAdminUser()` creates an admin **only** when
  `ADMIN_EMAIL` + `ADMIN_PASSWORD` env vars are set — no default creds.

## Key components (client)

| Component | Role |
|---|---|
| `App.jsx` / `Shell` | Router shell; Lenis smooth scroll, scroll progress, chrome; `/admin*` bypasses all of it |
| `Scene3D.jsx` | R3F hero globe (attack arcs, shards, bloom) + kill-chain simulation; lazy-loaded, pauses off-screen |
| `Academy.jsx` | Course catalogue: track/level/search filters over `fetchCourses` |
| `CoursePage.jsx` | Course detail: modules, outcomes, syllabus, EnrollForm sidebar |
| `Services.jsx` | Service cards + detail briefs from `/api/services` |
| `Sections.jsx` | Methodology, Pricing, Testimonials, FAQ — latter two settings-driven |
| `Research.jsx` | Article cards + localStorage bookmarks (home + `/research`) |
| `Contact.jsx` | Lead form → `POST /api/leads`; shows admin-set contact email |
| `AdminPage.jsx` | ~1100-line admin console: overview stats + CRUD drawers/tables |
| `AuthContext.jsx` | Session state, login/register/logout, CSRF persistence |

## Server internals

- `index.js` — middleware order matters: security headers → CORS
  allow-list → JSON parser → cookie parser → session attach → rate limits
  → routes → error handler. On Vercel, `initDb()` runs lazily per cold
  start via `ensureDb()`.
- `db.js` — dual-mode data layer. With `DATABASE_URL`: `pg.Pool` (SSL for
  Neon) + idempotent `CREATE TABLE IF NOT EXISTS` + `ALTER … IF NOT
  EXISTS` migrations + `ensureAdminUser()`. Without it: in-memory arrays
  mirroring the same API. All functions branch on `pool`.
- `validate.js` — every write endpoint validates through these helpers
  (`reqString`, `reqEnum`, `reqSlug`, `stringList`, `paragraphs`,
  `validModules`, `validHeroStats`, `validPairs`, `imageRef`).
- `seedData.js` — intentionally empty content arrays; exports
  `articleCategories` and `defaultSettings` (the only "seed" left).

## Deployment

- **Vercel**: `vercel.json` builds `client/dist`, rewrites `/api/*` →
  `api/index.js` (maxDuration 60s, region sin1). Env vars needed:
  `DATABASE_URL`, `ADMIN_*`, optional `CORS_ORIGIN`.
- **Self-host**: `npm run dev`/`start` for server, static host for
  `client/dist` with `VITE_API_BASE` or a `/api` proxy.
- **Local DB**: `docker compose up -d` → Postgres on :5432.
