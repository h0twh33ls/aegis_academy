# API & Database

Complete reference for the Express API (`server/src/index.js`), environment
variables, and the Postgres schema (`server/src/db.js`).

Response convention: `{ ok: true, data }` / `{ ok: false, error }`.
Errors: `400` validation, `401` unauthenticated, `403` forbidden/CSRF,
`404` not found, `409` conflict, `429` rate-limited, `500` server error.

## Environment variables

### `server/.env` (see `server/.env.example`)

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | No* | Postgres connection string. Neon in prod (`*.neon.tech`, SSL auto-enabled); local Docker otherwise. Unset → in-memory store (resets on restart). |
| `PORT` | No | API port, default `4000`. |
| `CORS_ORIGIN` | No | Additional comma-separated origins. Local Vite origins and Vercel deployment URLs are allowed automatically. |
| `ADMIN_NAME` | For admin access | Display name of the bootstrapped admin. |
| `ADMIN_EMAIL` | For admin access | Admin login email — **required** together with password. |
| `ADMIN_PASSWORD` | For admin access | Admin password (scrypt-hashed on creation). |
| `NODE_ENV` / `VERCEL` | Set by platform | `isProd` flag → secure cookies + HSTS + generic 500s. |

\* Without `DATABASE_URL` everything works but data is lost on restart.

### Client

| Variable | Purpose |
|---|---|
| `VITE_API_BASE` | Build-time API origin override (default `''` = same origin / Vite proxy). |

### Vercel project env

`DATABASE_URL`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, optional
`CORS_ORIGIN`.

## Auth model

- Login/register set two cookies: `aegis_session` (httpOnly, SameSite=Lax,
  Secure in prod, 7-day absolute TTL) and `aegis_csrf` (JS-readable). Sessions
  also expire after 30 minutes idle. The raw CSRF
  token is also returned in the JSON body; the client stores it in
  `localStorage` and sends it as `x-csrf-token` on mutations. `getCsrfFromReq`
  also accepts the `aegis_csrf` cookie as fallback on protected routes;
  authenticated enrolment submissions specifically require the CSRF header.
- Session tokens are SHA-256-hashed before storage; passwords are
  `salt:scryptHash` (`crypto.scryptSync`, per-user 16-byte random salt,
  `N=16384`, `r=8`, `p=1`). Password changes revoke existing sessions and
  establish a fresh session.

## Public routes

| Method & path | Body / query | Notes |
|---|---|---|
| `GET /api/health` | — | `{ ok, service, database, uptimeSeconds }` |
| `GET /api/services` | — | All services |
| `GET /api/services/:slug` | — | 404 if missing |
| `GET /api/courses` | `?track=&level=&search=` | `track`/`level` accept `All` or a value |
| `GET /api/courses/:slug` | — | Full course incl. modules |
| `GET /api/articles` | `?category=&search=` | `category` accepts `All` |
| `GET /api/articles/:slug` | — | Full article body (paragraph array) |
| `GET /api/settings` | — | Public settings object |
| `POST /api/enrollments` | `{ courseSlug, name, email, phone?, cohort? }` | Rate-limited (30/15min). Guest submissions are allowed; signed-in users must send `x-csrf-token`. Course must exist → 201 |
| `POST /api/leads` | `{ name, email, company?, interest, message? }` | `interest` ∈ INTERESTS enum → `201 { ref }` |

## Auth routes

| Method & path | Body | Notes |
|---|---|---|
| `POST /api/auth/register` | `{ name, email, password }` | `authLimiter` 10/15min; password ≥ 8; 409 on duplicate email; sets cookies, returns `{ user, csrfToken }` |
| `POST /api/auth/login` | `{ email, password }` | Same limiter; 401 on bad credentials |
| `POST /api/auth/logout` | — | Deletes session, clears cookies |
| `GET /api/auth/me` | — | Session cookie → `{ user, csrfToken }`; 401 if none |
| `POST /api/auth/change-password` | `{ current, next, confirm }` | Requires session + CSRF; rotates session on success |
| `GET /api/me/enrollments` | — | Session → caller's enrolments (by account ID) |

## Admin routes

All require `requireAdmin` (admin session). All mutations also require
`requireCsrf`. GET routes need only the session.

| Method & path | Purpose |
|---|---|
| `GET /api/admin/overview` | Counts + 5 recent enrolments & leads |
| `GET /api/stats` | Admin-only counts: courses/services/articles/users/enrolments/leads |
| `GET /api/admin/settings` | Full settings object |
| `PATCH /api/admin/settings` | Partial update: `contactEmail`, `announcement`, `heroStats` (0 or 4), `testimonials[]`, `faqs[]` |
| `GET /api/admin/users` | All users (public fields) |
| `POST /api/admin/users` | `{ name, email, password ≥8, role? }` → 201; 409 duplicate |
| `PATCH /api/admin/users/:id` | `{ role: 'user'\|'admin' }`; can't demote last admin |
| `DELETE /api/admin/users/:id` | Deletes user + sessions; can't delete last admin |
| `GET /api/admin/courses` | Same filters as public `/api/courses` |
| `POST /api/admin/courses` | Full course object (see schema below) |
| `PATCH /api/admin/courses/:slug` | Partial update; slug immutable |
| `DELETE /api/admin/courses/:slug` | Deletes course + its enrolments |
| `GET/POST /api/admin/services` | List / create service |
| `PATCH/DELETE /api/admin/services/:slug` | Update / delete |
| `GET/POST /api/admin/articles` | List (`?category=&search=`) / create |
| `PATCH/DELETE /api/admin/articles/:slug` | Update / delete |
| `GET /api/admin/enrollments` | All enrolments (admin view) |
| `PATCH /api/admin/enrollments/:ref` | `{ name?, email?, phone?, cohort? }` |
| `DELETE /api/admin/enrollments/:ref` | Delete |
| `GET /api/admin/leads` | All leads |
| `PATCH /api/admin/leads/:id` | `{ name?, email?, company?, interest?, message?, status? }` |
| `DELETE /api/admin/leads/:id` | Delete |

### Field shapes (validated in `server/src/schemas.js`)

- **Course**: `slug`, `title`, `track`, `level` ∈ `Beginner|Intermediate|Advanced`,
  `durationWeeks` 1–52, `lessons` 1–500, `format`, `priceInr` 0–9,999,999,
  `rating` 0–5, `students`, `description`, `outcomes[]`, `syllabus[]`,
  `image` (`/images/…` or `https://`), `modules[]` (`{title, duration,
  topics[], lab}` ≤12), `prerequisites[]`, `whoFor[]`, `tools[]`,
  `projects[]`, `careerRoles[]`.
- **Service**: `slug`, `icon` (≤4 chars), `title`, `subtitle`,
  `description`, `points[]`, `tag`, `details[]` (paragraphs),
  `deliverables[]`, `timeline`, `format`, `standards[]`, `whoFor`,
  `sampleOutcome`.
- **Article**: `slug`, `title`, `category` ∈ `articleCategories` (minus
  `All`), `excerpt` ≤300, `author`, `date`, `readMinutes` 1–200,
  `tags[]`, `featured`, `content[]` (paragraphs).
- **Settings**: `contactEmail`, `announcement` ≤300, `heroStats`
  (empty or exactly 4 × `{value:int, suffix, label}`), `testimonials[]`
  (`{quote, author}`), `faqs[]` (`{question, answer}`).
- **Enums**: lead `interest` ∈ `vapt, red-team, ethical-hacking,
  cloud-security, soc-blue-team, compliance-audit, academy, other`;
  lead `status` ∈ `new, contacted, qualified, closed`.

## Database schema (`db.js` `initDb`)

Tables are created idempotently (`CREATE TABLE IF NOT EXISTS` +
`ALTER … IF NOT EXISTS` for newer columns). JSONB columns are mapped to
camelCase in JS (`mapCourse`, `mapService`, `mapArticle`).

```sql
services    (slug PK, icon, title, subtitle, description,
             points JSONB, tag, details JSONB, deliverables JSONB,
             timeline, engagement_format, standards JSONB,
             who_for, sample_outcome)

courses     (slug PK, title, track, level, duration_weeks INT, lessons INT,
             format, price_inr INT, rating NUMERIC(2,1), students INT,
             description, outcomes JSONB, syllabus JSONB, image,
             modules JSONB, prerequisites JSONB, who_for JSONB,
             tools JSONB, projects JSONB, career_roles JSONB)

enrollments (id SERIAL PK, ref UNIQUE, course_slug → courses(slug),
             user_id → users(id) nullable, name, email, phone, cohort,
             created_at TIMESTAMPTZ)

leads       (id SERIAL PK, ref UNIQUE, name, email, company, interest,
             message, status DEFAULT 'new', created_at TIMESTAMPTZ)

articles    (slug PK, title, category, excerpt, author,
             published_on TEXT, read_minutes INT, tags JSONB,
             featured BOOL, content JSONB)

users       (id SERIAL PK, name, email UNIQUE, password_hash,
             role DEFAULT 'user', must_change_password BOOL,
             created_at TIMESTAMPTZ)

sessions    (id SERIAL PK, token_hash UNIQUE, csrf_hash,
             user_id → users(id) ON DELETE CASCADE,
             expires_at TIMESTAMPTZ, last_activity_at TIMESTAMPTZ,
             created_at TIMESTAMPTZ)

settings    (key PK, value JSONB, updated_at TIMESTAMPTZ)
             -- single row: key='site'
```

### Notes

- **Memory mode** mirrors the same functions with arrays; user ids are
  numbers in memory vs strings from URL params — always compare via
  `String(id)`.
- Deleting a course deletes its enrolments in a Postgres transaction
  (explicit removal in memory mode).
- Enrolments are associated to an account only when submitted while signed
  in with the same account email. Historical email-only enrolments are not
  automatically linked.
- The last-admin constraint is enforced during the database mutation under
  a transaction lock; concurrent demotions/deletions cannot remove all admins.
- Unknown API paths return JSON `404`; malformed and oversized JSON bodies
  return JSON `400` and `413`, respectively.
- `settings` is a single JSONB document (`key='site'`) holding
  `{ contactEmail, announcement, heroStats, testimonials, faqs }`.
- Enrolment/lead refs look like `AEG-ENR-XXXX-001` / `AEG-LEAD-…`.
- Rate limits: `/api` 300/15min, `/api/auth/*` 10/15min,
  public writes 30/15min. In-memory limiter is per-instance (fine for
  single-process; Vercel relies on edge limits too).
