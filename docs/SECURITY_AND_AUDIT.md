# Security and Architecture Audit

This report documents the security, architecture, performance, and UI changes made in this audit. It also records operational constraints that require deployment-specific verification. The audit is not a guarantee that every possible vulnerability has been found.

## Phase 1 — Security hardening

### Findings addressed

| Area | Finding | Remediation |
|---|---|---|
| Password compatibility | Existing accounts may have 64-byte scrypt hashes while the updated writer produces 32-byte hashes. Verifying only the new format could lock out existing users. | Verification accepts both hash lengths with `timingSafeEqual`; after a successful legacy login, the password is rehashed in the current format. |
| Session lifetime | The former idle period exceeded the absolute lifetime and therefore did not provide a useful idle timeout. Password changes also needed to revoke other active sessions. | Sessions now expire after 30 minutes idle or 7 days absolute. Password changes atomically replace all user sessions and issue a new session; role changes revoke the affected user's sessions. |
| CSRF comparisons and mutation protection | Cookie-authenticated writes require a CSRF check; comparing token hashes with ordinary string equality is avoidable timing leakage. | Mutations require the CSRF header/token and compare hashes using a constant-time helper. Auth cookies use `HttpOnly`, `SameSite=Lax`, and `Secure` in production. |
| Account data ownership | Email-based enrolment lookup did not prove that the current account owned a record. | Dashboard enrolments are fetched by `user_id`. New enrolments are linked only when submitted while signed in with the same account email. Historical email-only enrolments are deliberately not auto-linked. |
| Request validation | Untrusted request data needs explicit bounds and field allowlists. | Strict Zod schemas validate auth/public/admin bodies, query parameters, and route identifiers before use. Unknown body/query fields are rejected. |
| HTTP security and error handling | Response headers, cross-origin policy, and client-facing error details need explicit production controls. | Helmet configures CSP and standard security headers; CORS uses local development origins plus Vercel/CORS environment allowlists; production errors are logged with a request identifier and return a sanitized message. |

### Controls in place

- Passwords use per-user 16-byte random salts and scrypt (`N=16384`, `r=8`, `p=1`). Passwords and session tokens are compared using constant-time comparison where applicable.
- Session tokens are stored as SHA-256 hashes. Public user objects do not include password hashes or raw session tokens.
- Admin routes require authentication and the `admin` role; mutations also require CSRF validation. The last-admin protections remain in place.
- SQL values use parameterized queries. Dynamic query structure is selected from fixed application-controlled routes/fields rather than interpolated user input.
- The database pool is limited to five connections, has idle/connect timeouts, and verifies TLS certificates for Neon. Multi-query writes use a transaction helper that rolls back on failure and always releases the client.
- Rate limits apply globally, to authentication routes, and to public writes. Express trusts the Vercel proxy only when running on Vercel.

### Data migration and account behavior

Schema initialization adds `last_activity_at` and nullable `enrollments.user_id` columns and creates indexes. Existing enrolments remain unlinked: linking historical records by email alone could expose one person's records to another account. New dashboard-visible enrolments must be submitted while authenticated using that account's email. No destructive data migration is performed.

## Phase 2 — Architecture and serverless resilience

- The Express composition root mounts separate public, auth, and admin routers. Auth business workflows are in an auth service; SQL and transaction behavior remain in the database module.
- The Vercel entry point and `vercel.json` routing were left unchanged.
- The database pool is configured for serverless usage (`max: 5`, `idleTimeoutMillis: 10000`, `connectionTimeoutMillis: 5000`).
- Client API calls include credentials, have a 15-second abort timeout, and notify auth state when protected requests return 401. Protected routes wait for initial session hydration before rendering protected content.
- ESLint configurations and package scripts cover the client and server, including React hooks checks.

## Phase 3 — Performance, SEO, and rendering

- The Three.js scene has a lightweight fallback, a capped DPR, and reduced-motion/low-power behavior. Vite separates React, routing, motion, and Three.js-related vendor dependencies into chunks.
- Lenis is cleaned up on unmount and excludes dialogs/nested scroll regions.
- The document includes Open Graph defaults; `robots.txt` and `sitemap.xml` are provided. The sitemap currently uses `https://aegis-academy.vercel.app`; confirm this is the canonical production hostname and update it if the deployment uses another domain.
- The Three.js vendor chunk remains large (approximately 905 KB minified in the measured build); chunk splitting improves caching but does not reduce that payload by itself.

## Phase 4 — UI, accessibility, and forms

- Added loading skeletons, empty states, submit-in-progress/disabled states, and inline field validation feedback to the audited async forms and views.
- Added visible keyboard focus styles, labels/associations for form controls, and reduced-motion styling.
- Enrolment messaging explains the account-linking behavior. Catalogue content remains admin-managed; no fabricated catalogue or testimonial data was added.

## Verification

The implementation was validated with focused auth and database tests, client/server linting, a production client build, dependency audit, and a local API smoke test covering health/security headers, strict query rejection, registration, password change, and invalidation of the other session and old password. The Three.js chunk-size warning noted above is an optimization follow-up, not a build failure.

## Operational follow-ups

1. Confirm the production canonical hostname used by the sitemap.
2. Deploy with a valid `DATABASE_URL`, `CORS_ORIGIN` if the canonical frontend origin differs from the Vercel-provided URLs, and admin bootstrap credentials supplied through environment variables.
3. If account linking of historical enrolments is needed, use a verified ownership workflow; do not infer ownership solely from matching email addresses.

## Follow-up review fixes

A subsequent bug review identified and fixed these additional edge cases:

- Concurrent admin demotions/deletions could race the last-admin check. The invariant is now enforced inside transactions under a PostgreSQL advisory lock, with equivalent protection in the in-memory store.
- Simultaneous account creation with the same email could pass the pre-check and surface a database error. User creation now handles uniqueness atomically, and duplicate registration/admin creation returns a conflict response.
- Malformed or oversized JSON previously reached the generic server-error handler; API clients now receive structured 400/413 responses, and unknown API paths return structured 404 responses.
- A failed logout request previously cleared only client-side auth state while leaving the HttpOnly server session valid. Logout now clears state only after the server confirms, and its UI callers surface failures.
- Fetch timeouts previously stopped when response headers arrived rather than after the body was read. The timeout now covers response parsing; invalid JSON responses are reported explicitly. Session hydration also ignores stale responses after a login/register action.
- The unused public stats endpoint exposed user, enrolment, and lead totals; it now requires an admin session. The rate-limit middleware uses the supported named export to avoid a dependency deprecation warning.
- Authenticated enrolment submissions now require the session CSRF token in `X-CSRF-Token`; anonymous guest submissions remain available. This closes the cookie-authenticated route flagged by CodeQL without treating query validation or CORS as CSRF controls.
