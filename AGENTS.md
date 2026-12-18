# AGENTS.md — Working agreements for this repo

Guidance for AI agents (and humans) working in this codebase. Read this before
making changes.

## Commands

```bash
npm run install:all   # installs server + client + root deps (run once)
npm run dev           # server :4000 + client :5173 concurrently
npm run dev:server    # API only (node --watch src/index.js)
npm run dev:client    # Vite only (:5173, proxies /api → :4000)
npm run build         # production build → client/dist
npm run seed          # server/src/seed.js — schema init only (no content seed)
```

- Requires **Node.js ≥ 18**. If `node`/`npm` are not on PATH, the Devin app
  binary can run them: set `ELECTRON_RUN_AS_NODE=1` and invoke
  `Devin.exe <script>` (works for `node --check`, `vite build`, etc.).
- No test suite exists. Verification = `npm run build` (client) plus
  `node --check` on server files, or a live smoke test of `/api/health`.
- DB is optional: without `DATABASE_URL` the API uses an in-memory store.

## Layout & naming

- Monorepo-ish: `client/` (React SPA), `server/` (Express API), root
  `package.json` orchestrates both, `api/index.js` is the Vercel entry.
- Everything is **ESM** (`"type": "module"` in all package.json files).
  Use `import`/`export`, never `require`.
- Client files: `PascalCase.jsx` for components/pages, `camelCase.js` for
  plain modules (`api.js`, `utils.js`, `catalog.js`).
- Server files: `camelCase.js` (`index.js`, `db.js`, `auth.js`, `validate.js`,
  `seedData.js`, `seed.js`).
- UI primitives live in `client/src/components/ui/` (shadcn-style, Radix
  under the hood). Reuse them — `Button`, `Input`, `Label`, `NativeSelect`,
  `Textarea`, `Badge`, `Card`, `Tabs`, `Accordion` — don't hand-roll.

## Styling rules

- Tailwind CSS only; theme tokens are HSL CSS variables (`bg-background`,
  `text-foreground`, `border-border`, `text-primary`, …) defined in
  `client/src/index.css` + `tailwind.config.js`.
- Palette is dark-only, black/red "ops terminal" aesthetic. Fonts:
  `font-display` (Space Grotesk), `font-impact` (Anton), `font-mono`
  (JetBrains Mono), `font-sans` (Inter).
- Use `cn()` from `client/src/lib/utils.js` for conditional classes.
- Decorative motion comes from `client/src/components/motion.jsx`
  (`Reveal`, `Stagger`, `Counter`, `EASE`) and Framer Motion — match
  existing stagger/delay patterns instead of inventing new ones.

## Data & content rules

- **No mock/seed/demo data.** Catalogue content (courses, services,
  articles) and site copy (hero stats, testimonials, FAQs, announcement,
  contact email) is admin-managed via `/admin` → stored in Postgres.
  `server/src/seedData.js` intentionally exports empty arrays — keep it
  that way; `catalog.js` holds only UI filter constants.
- All client data comes from `client/src/lib/api.js`. Never hardcode
  catalogue records or fabricated stats in components.
- API writes are validated in `server/src/validate.js` — extend the
  validators when adding fields, don't bypass them.

## Auth & security conventions

- Cookie session (`aegis_session`, httpOnly) + CSRF token (`aegis_csrf`,
  readable) + `x-csrf-token` header on every mutation. `api.js` handles
  this automatically — use `postJson`/`patchJson`/`deleteJson` via the
  exported helpers.
- Admin routes: `requireAdmin` + `requireCsrf` middleware in
  `server/src/index.js`. The last admin cannot be demoted/deleted.
- Never commit secrets. `.env` files are gitignored; `.env.example` holds
  placeholders only. Admin account is created solely from
  `ADMIN_NAME`/`ADMIN_EMAIL`/`ADMIN_PASSWORD` env vars.
- Passwords: scrypt via `server/src/auth.js` (`hashPassword`/`verifyPassword`).

## API conventions

- Responses are always `{ ok: true, data }` or `{ ok: false, error }`.
- Slugs: lowercase-hyphenated (`SLUG_RE` in validate.js), immutable after
  create (PATCH routes ignore slug changes).
- Public reads: `GET /api/*`; public writes (enrollments, leads) are
  rate-limited; admin mutations need admin session + CSRF.
- In-memory mode quirk: user ids are numbers in memory but params arrive
  as strings — compare with `String(a) === String(b)` (see `db.js`).

## Git

- Conventional commits (`feat(scope):`, `fix:`, `chore:`), matching
  existing history. Don't push unless asked.
