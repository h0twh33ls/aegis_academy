# Tech Stack

Exact frameworks, versions, and services currently in use. Sources:
`package.json` (root, `client/`, `server/`), `vercel.json`, `docker-compose.yml`.

## Runtime & tooling

| Item | Version / detail |
|---|---|
| Node.js | `>=18` (server `engines`); developed/tested on Node 24 |
| Package manager | npm (workspaces-style `--prefix` scripts, no npm workspaces) |
| Module system | ESM everywhere (`"type": "module"`) |
| Git | GitHub — `github.com/h0twh33ls/aegis_academy`, branch `main` |
| Deployment | Vercel (serverless) — see `vercel.json`, `api/index.js` |

## Client (`client/`)

### Core
- **React** `^18.3.1` + **react-dom** `^18.3.1`
- **react-router-dom** `^7.18.8` (BrowserRouter, nested `<Routes>`)
- **Vite** `^6.0.7` + **@vitejs/plugin-react** `^4.3.4`
- **Tailwind CSS** `^3.4.17` + **tailwindcss-animate** `^1.0.7` + **autoprefixer** `^10.7.1` + **postcss** `^8.5.35`

### UI
- **shadcn-style primitives** in `src/components/ui/` built on Radix:
  - `@radix-ui/react-accordion` `^1.3.5`
  - `@radix-ui/react-label` `^2.1.20`
  - `@radix-ui/react-slot` `^1.5.3` (asChild buttons/links)
  - `@radix-ui/react-tabs` `^1.2.5`
- **class-variance-authority** `^0.7.1`, **clsx** `^2.1.1`, **tailwind-merge** `^3.7.3` (`cn()` helper)
- **lucide-react** `^1.94.0` (icons)

### Motion & 3D
- **framer-motion** `^15.0.3`
- **lenis** `^1.3.31` (smooth scrolling, site shell only)
- **three** `^0.167.1`
- **@react-three/fiber** `^8.17.10`
- **@react-three/drei** `^9.122.0`
- **@react-three/postprocessing** `^2.16.5` + **postprocessing** `^6.36.0` (bloom, grain)

### Fonts (Google Fonts, `index.html`)
Anton, Inter, JetBrains Mono, Space Grotesk.

## Server (`server/`)

- **Express** `^4.21.2`
- **pg** `^8.13.1` (node-postgres)
- **cors** `^2.8.5`, **dotenv** `^16.4.7`
- **express-rate-limit** `^8.7.6`
- Auth is dependency-free: `node:crypto` scrypt + SHA-256 token hashing (`src/auth.js`)
- Depends on the root package via `"aegis-cyber-institute": "file:.."` (shared cors/dotenv/pg/rate-limit)

## Root (`package.json`)

- **concurrently** `^9.1.2` (dev: runs server + client together)
- Same runtime deps as server (cors, dotenv, express, express-rate-limit, pg) for the Vercel function path.

## External services

| Service | Use |
|---|---|
| **Neon PostgreSQL** | Production/hosted Postgres (`DATABASE_URL`, `*.neon.tech`, SSL required) |
| **Vercel** | Hosting: static `client/dist` + `api/index.js` serverless function (region `sin1`, `maxDuration` 60s) |
| **Docker** | `postgres:16-alpine` local dev DB (`docker-compose.yml`, port 5432) |
| **Google Fonts** | Anton / Inter / JetBrains Mono / Space Grotesk |
| **GitHub** | Source repo `h0twh33ls/aegis_academy` |

## Notable absences

- No test framework, no linter config, no TypeScript, no ORM (raw `pg` SQL),
  no state-management library (React context only), no cookie-parser
  (hand-rolled parser in `index.js`).
