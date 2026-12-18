# Aegis — Cyber Security Institute

A futuristic, visually rich website for a **Cyber Security Institute** with two halves:

- 🎓 **Academy** — live-filterable course catalogue (Ethical Hacking, VAPT, Red Team, Blue Team,
  Cloud, GRC…), course detail modals and seat-reservation enrolments.
- 🛡️ **Services** — VAPT, Red Teaming, Ethical Hacking, Cloud Security, SOC/Blue Team and
  Audit & Compliance, plus a “book an assessment” lead form.

**Stack:** React + Vite + Tailwind CSS + shadcn/ui (Radix primitives in `src/components/ui/`) +
Framer Motion + Lenis smooth scroll + Three.js (`@react-three/fiber` / `drei` /
`@react-three/postprocessing`) · Express + Node · PostgreSQL (**Neon** in production,
local Docker for testing).

The hero is a real-time 3D scene: a rotating point-cloud globe under red-team attack arcs with
animated packets, an instanced debris-shard field, a pulsing wireframe core, orbiting satellites,
bloom + film-grain post-processing and pointer parallax. A second lazy-loaded 3D “simulation core”
powers the kill-chain section. Both canvases **pause rendering when off-screen** and the 3D chunk
is code-split from the main bundle.

---

## Quick start (no database needed)

You need **Node.js 18+**. With no `DATABASE_URL` set, the API runs on an in-memory store
(catalogue still works; enrolments/leads reset on restart) — perfect for a first look.

```bash
npm run install:all   # installs client, server and the root helper
npm run dev           # server on :4000 + client on :5173 (concurrently)
# open http://localhost:5173
```

Prefer two terminals? `npm run dev:server` and `npm run dev:client`.

> The client talks to the API via Vite’s `/api` proxy ( → `localhost:4000`).
> All catalogue data comes from the API — there is no bundled/mock content.
> Form submissions surface real errors instead of faking success.

## Database — Neon (recommended) or local Postgres

Tables (`courses`, `services`, `articles`, `enrollments`, `leads`, `users`,
`sessions`, `settings`) are **created automatically** on server start. There is no
seed data — the catalogue starts empty and is populated via the admin dashboard.

### Option A — Neon PostgreSQL

1. Create a free project at <https://neon.tech>.
2. Copy its connection string (looks like
   `postgresql://user:pass@ep-xxx.ap-southeast-1.aws.neon.tech/dbname?sslmode=require`).
3. Create `server/.env` from `server/.env.example` and set `DATABASE_URL=…`.
4. `npm run dev` — the server logs `[db] PostgreSQL connected (Neon) — schema ready.`

### Option B — Local PostgreSQL via Docker (testing only)

```bash
docker compose up -d     # postgres:16 on localhost:5432 (db/user/pass: aegis)
```

Then in `server/.env`:

```
DATABASE_URL=postgresql://aegis:aegis@localhost:5432/aegis
```

`npm run seed` just runs `initDb()` — it creates the schema and default settings
row; there is no content to seed (everything is admin-created).

## API

| Endpoint | Description |
|---|---|
| `GET /api/health` | Liveness + active database mode (`postgres` / `memory`) |
| `GET /api/services` | All services (VAPT, Red Teaming, …) |
| `GET /api/services/:slug` | Single service brief |
| `GET /api/courses?track=&level=&search=` | Filterable course catalogue |
| `GET /api/courses/:slug` | Single course |
| `GET /api/settings` | Public site settings (announcement, hero stats, testimonials, FAQs, contact email) |
| `POST /api/enrollments` | `{ courseSlug, name, email, phone?, cohort? }` → `{ ref }` |
| `POST /api/leads` | `{ name, email, company?, interest, message? }` → `{ ref }` |
| `GET /api/stats` | Admin-only catalogue, user, enrolment and lead counts |
| `GET /api/articles?category=&search=` | Research articles (featured flag honoured) |
| `GET /api/articles/:slug` | Single article with full body |
| `POST /api/auth/register` | `{ name, email, password }` → `{ user, csrfToken }` + session cookie |
| `POST /api/auth/login` | `{ email, password }` → `{ user, csrfToken }` + session cookie |
| `GET /api/auth/me` | Session cookie → current user + CSRF token |
| `POST /api/auth/logout` | Revoke session |
| `GET /api/me/enrollments` | Session → the signed-in user's enrolments (dashboard) |

### Admin dashboard (`/admin`)

There are **no seeded accounts**. Create `server/.env` and set the admin bootstrap
credentials — the admin is created automatically on startup:

```bash
ADMIN_NAME="Aegis Administrator"
ADMIN_EMAIL=admin@yourdomain.com
ADMIN_PASSWORD=a-long-random-password
```

Sign in at `/login` — admins are redirected to `/admin`, a standalone console
(no site chrome) with full CRUD over **courses, services, articles, enrolments,
leads, users and site settings** (hero stats, announcement, testimonials, FAQs,
contact email — all rendered live on the public site).

All `/api/admin/*` mutations require the admin role **and** a CSRF token
(`x-csrf-token` header, issued at login). The last admin cannot be demoted or
deleted.

Admin endpoints (all under `/api/admin/`, GETs need only the admin session,
mutations also need CSRF): `overview`, `settings` (GET/PATCH), `users`
(GET/POST, `PATCH`/`DELETE /:id` for role/delete), and full CRUD on
`courses`, `services`, `articles`, `enrollments` (`PATCH`/`DELETE /:ref`),
and `leads` (`PATCH`/`DELETE /:id`). See `docs/API_AND_DB.md` for the full table.

Validation: names/emails/interests are checked server-side; bad input returns
`400 { ok:false, error }`.

## Project layout

```
client/                 React + Vite + Tailwind + shadcn/ui + Framer Motion + Three.js
  tailwind.config.js    shadcn theme tokens (black/red), Anton/Space Grotesk/JetBrains Mono
  src/components/ui/    shadcn-style Button, Badge, Card, Tabs, Accordion, form controls (Radix)
  src/components/
    Scene3D.jsx         globe + attack arcs + shards (hero) and simulation core (kill chain)
    Navbar.jsx  Hero.jsx  Services.jsx  Academy.jsx  RedTeamOps.jsx
    Labs.jsx            animated terminal + threat feed
    Sections.jsx        methodology, pricing, testimonials, FAQ
    Research.jsx        article cards + bookmarks (shared by home & /research)
    Contact.jsx  Footer.jsx   motion.jsx (reveals, stagger, counters)
  src/pages/            HomePage · ArticlesPage (/research) · ArticlePage (/articles/:slug)
    AuthPages.jsx       LoginPage / RegisterPage · DashboardPage (protected, shows enrolments)
    AdminPage.jsx       AdminPage (/admin — standalone CRUD console)
  src/context/AuthContext.jsx  cookie session + CSRF token
  src/lib/api.js        API client (+ retry, admin CRUD helpers)
  src/data/catalog.js   UI filter constants (levels, categories, lead enums)
api/index.js            Vercel serverless entry — re-exports the Express app
vercel.json             Vercel build/rewrite config (sin1, /api → function)
server/
  src/index.js          Express app composition, middleware, auth and error handling
  src/routes/           Public, auth and admin HTTP routes
  src/services/         Authentication workflows
  src/db.js             Postgres (Neon/local) or in-memory data layer + auto-schema
  src/auth.js           scrypt password hashing + session/CSRF token helpers
  src/schemas.js         Strict Zod request body, query and parameter validation
  src/seedData.js       empty catalogue + article categories + default settings
  src/seed.js           `npm run seed` helper (schema init only)
docker-compose.yml      local Postgres for testing
docs/                   TECH_STACK · ARCHITECTURE · API_AND_DB
AGENTS.md               conventions & commands for AI agents
```

## Production notes

- Build the client: `npm run build` → deploy `client/dist` anywhere static; point
  `VITE_API_BASE` (build-time) at your API origin, or keep the `/api` proxy in your host config.
- Deploy `server/` on any Node host with `DATABASE_URL` set to your **Neon** connection string,
  `PORT` provided by the platform, and `ADMIN_EMAIL`/`ADMIN_PASSWORD` for the admin account.
  Schema is created automatically on boot; there is no seed data — all content is
  created through the admin dashboard.
- Or deploy the whole repo to Vercel — `vercel.json` builds `client/dist` and routes
  `/api/*` to the serverless function in `api/index.js`. Set `DATABASE_URL`,
  `ADMIN_*`, and optionally `CORS_ORIGIN` in the Vercel project env vars.
