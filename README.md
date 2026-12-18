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
> Catalogue reads fall back to bundled data if the API is down; form submissions always
> go to the API and surface real errors instead of faking success.

## Database — Neon (recommended) or local Postgres

Tables (`courses`, `services`, `enrollments`, `leads`) are **created and seeded automatically**
on server start. You never run migrations by hand.

### Option A — Neon PostgreSQL

1. Create a free project at <https://neon.tech>.
2. Copy its connection string (looks like
   `postgresql://user:pass@ep-xxx.ap-southeast-1.aws.neon.tech/dbname?sslmode=require`).
3. Create `server/.env` from `server/.env.example` and set `DATABASE_URL=…`.
4. `npm run dev` — the server logs `[db] PostgreSQL connected (Neon) — schema ready & seeded.`

### Option B — Local PostgreSQL via Docker (testing only)

```bash
docker compose up -d     # postgres:16 on localhost:5432 (db/user/pass: aegis)
```

Then in `server/.env`:

```
DATABASE_URL=postgresql://aegis:aegis@localhost:5432/aegis
```

Optional one-off seeding: `npm run seed`.

## API

| Endpoint | Description |
|---|---|
| `GET /api/health` | Liveness + active database mode (`postgres` / `memory`) |
| `GET /api/services` | All services (VAPT, Red Teaming, …) |
| `GET /api/courses?track=&level=&search=` | Filterable course catalogue |
| `GET /api/courses/:slug` | Single course |
| `POST /api/enrollments` | `{ courseSlug, name, email, phone?, cohort? }` → `{ ref }` |
| `POST /api/leads` | `{ name, email, company?, interest, message? }` → `{ ref }` |
| `GET /api/stats` | Catalogue + enrolment/lead counts |
| `GET /api/articles?category=&search=` | Research articles (featured flag honoured) |
| `GET /api/articles/:slug` | Single article with full body |
| `POST /api/auth/register` | `{ name, email, password }` → `{ token, user }` (scrypt-hashed) |
| `POST /api/auth/login` | `{ email, password }` → `{ token, user }` (demo: `demo@aegis.lab` / `DemoPass123!`) |
| `GET /api/auth/me` | Bearer-token → current user |
| `POST /api/auth/logout` | Revoke session token |
| `GET /api/me/enrollments` | Bearer-token → the signed-in user's enrolments (dashboard) |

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
  src/context/AuthContext.jsx  session token (localStorage) + /api/auth/me validation
  src/lib/api.js        API client (+ retry, offline catalogue fallback)
  src/data/fallback.js  bundled catalogue (first paint / API-down)
server/
  src/index.js          Express app & routes
  src/db.js             Postgres (Neon/local) or in-memory data layer + auto-seed
  src/seedData.js       canonical courses & services
  src/seed.js           `npm run seed` helper
docker-compose.yml      local Postgres for testing
```

## Production notes

- Build the client: `npm run build` → deploy `client/dist` anywhere static; point
  `VITE_API_BASE` (build-time) at your API origin, or keep the `/api` proxy in your host config.
- Deploy `server/` on any Node host with `DATABASE_URL` set to your **Neon** connection string
  and `PORT` provided by the platform. Auto-seeding runs on boot.
- Replace the placeholder contact email (`hello@aegis-institute.example`) and the seed
  prices/ratings in `server/src/seedData.js` with your real offering.
