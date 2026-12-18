# AGENTS.md — Blood Donation Application (Backend)

> Produced from a full repository audit on 2026-12-18 and updated after each phase. Every claim below is backed by inspected files. **Phase 2 (backend foundation) is implemented and verified:** `src/` exists with config, middlewares, utils, `app.ts`, `server.ts`, working scripts, and a live `/api/health` endpoint. **Feature modules (auth, users, donors, donation-requests, payments, chatbot) do not exist yet** — never document them as working.

---

## 1. Project Overview

**Project name:** Blood Donation Application — Backend
**Purpose:** REST API for the Blood Donation Application: user registration/authentication with roles, donor search, donation request lifecycle management, funding via Stripe, and an AI chatbot that answers basic blood-donation questions.

**Current state (after Phase 2):** production-ready **foundation** — `src/` with Zod-validated environment config, reusable MongoDB connection, Express 5 app factory, central error handling, 404 handling, `/api/health`, structured safe logger, graceful shutdown, and runnable npm scripts. Verified: `type-check` ✅, `build` ✅, `dev` ✅, health 200 with `database: connected` ✅, graceful SIGTERM shutdown ✅. **No feature modules exist yet** (auth, users, donors, donation-requests, payments, chatbot are all pending from Phase 3 onwards). `npx tsc --noEmit` passes (it previously failed with `TS18003`).

**Companion repository:** `../blood-donation-frontend` (Next.js 16 App Router). See its `AGENTS.md` for the frontend contract and the workspace-level `AGENTS.md` for the shared overview.

## 2. Technology Stack (verified from `package.json` + installed `node_modules`)

| Layer | Package | Version | Intended use |
|---|---|---|---|
| Runtime | Node.js | v24.8.0 (observed) | `type: "module"` (ESM) |
| HTTP framework | `express` | 5.3.0 | Express **5** — breaking changes vs v4 (async error handling, `req.query` getter, path-to-regexp v8 route syntax) |
| Database | `mongodb` (official driver) | 7.10.1 | Native driver — **no ODM** (no Mongoose) |
| Auth | `better-auth` | 1.7.30 | Planned session/auth framework with MongoDB adapter |
| Password hashing | `bcryptjs` | 3.0.3 | Registration/login password hashing |
| Tokens | `jsonwebtoken` | 9.0.3 | JWT for protected APIs (assignment requirement) |
| Validation | `zod` | 4.6.7 | Request validation (**Zod v4** — API differs from v3) |
| Payments | `stripe` | 23.4.0 | **The only payment gateway** (test mode) |
| File upload | `multer` | 2.5.0 | Multipart parsing (e.g. avatar uploads) |
| AI chatbot | `@google/generative-ai` | 0.24.1 | Google Gemini API |
| CORS | `cors` | 2.8.6 | Cross-origin access for the frontend origin |
| Config | `dotenv` | 18.0.10 | Load `.env` |
| Dev runner | `tsx` | 4.23.16 | Run TypeScript directly |
| TypeScript | `typescript` | 7.1.2 | Compiler (**v7** — installed and functional via `npx tsc`) |
| Lint | `eslint` | 10.17.0 | Installed; **no ESLint config file exists yet** |

Type packages installed: `@types/express` 5.x, `@types/cors`, `@types/jsonwebtoken`, `@types/bcryptjs`, `@types/multer`, `@types/node` 26.x.

**Not installed / not used:** Mongoose, SSLCommerz SDK (must never be added), any test framework, any job scheduler, `helmet`, `express-rate-limit`, `cookie-parser`, `dotenv/config` alternatives.

## 3. Actual Directory Structure

```
blood-donation-backend/
├── AGENTS.md
├── package.json         # scripts: dev / build / start / type-check (+ default test placeholder)
├── package-lock.json
├── tsconfig.json        # strict TS, module nodenext, rootDir=src, outDir=dist, include=[src], types=[node]
├── .env.example         # template — Stripe vars (SSLCOMMERZ_* removed in Phase 2)
├── .env                 # local secrets (gitignored — never commit; do not read into docs)
├── .gitignore           # ignores .env, node_modules, dist, logs
├── node_modules/        # installed and consistent with package.json
├── src/                 # ← all source code (Phase 2)
│   ├── config/
│   │   ├── env.ts           # Zod-validated environment, fail-fast, never prints values
│   │   └── database.ts      # reusable MongoDB connection (connect/get/ping/close)
│   ├── middlewares/
│   │   ├── not-found.ts     # 404 handler (forwards ApiError)
│   │   └── error-handler.ts # centralised: ApiError / ZodError / body-parser / unknown → 500
│   ├── utils/
│   │   ├── response.ts      # sendSuccess / sendError / PaginationMeta
│   │   ├── api-error.ts     # ApiError + badRequest/unauthorized/forbidden/notFound
│   │   └── logger.ts        # structured JSON logger with sensitive-key redaction
│   ├── app.ts               # createApp(): CORS → parsers → /api/health → 404 → error handler
│   └── server.ts            # bootstrap: db connect → listen → graceful shutdown + process handlers
└── dist/                  # build output (gitignored)
```

**Not present yet (arrive with feature phases):** `src/modules/**` (auth, users, donors, donation-requests, payments, chatbot, dashboard), `src/types/`, `src/constants/`. Do not reference them as existing.

## 4. Modular Architecture (foundation built in Phase 2 — feature modules pending)

All backend feature code **must** follow this feature-based modular layout. Phase 2 built only the shared foundation layers (`config/`, `middlewares/`, `utils/`, `app.ts`, `server.ts`); every `modules/*` entry below is still unwritten:

```
backend/
├── src/
│   ├── config/                 # env loading, db connection, stripe client, constants
│   ├── modules/
│   │   ├── auth/               # register, login, session/JWT issuance
│   │   ├── users/              # profile, all-users admin management, block/unblock, roles
│   │   ├── donors/             # donor search (blood group + district + upazila)
│   │   ├── donation-requests/  # CRUD, status transitions, listing/filtering
│   │   ├── payments/           # Stripe checkout, webhook, funding history/stats
│   │   └── chatbot/            # Gemini-powered Q&A
│   ├── middlewares/            # auth (JWT), role guards, block-status guard, error handler
│   ├── utils/                  # response helpers, api error class, pagination
│   ├── types/                  # shared TypeScript types/interfaces
│   ├── constants/              # roles, statuses, blood groups, messages
│   ├── app.ts                  # express app: cors, json, routes, error handler
│   └── server.ts               # env load + db connect + listen
├── .env.example
├── package.json
└── tsconfig.json
```

**Responsibility split (one file/layer per concern — do not collapse them):**

| Layer | Responsibility |
|---|---|
| `route` | Declare endpoint paths, HTTP methods, wire validation + controller. No business logic. |
| `controller` | Parse/normalize `req`, call service, shape HTTP status + JSON response. No DB access. |
| `service` | Business rules: ownership checks, status-transition legality, role permissions, payment orchestration. |
| `repository` | MongoDB operations only (queries, projections, updates) against a collection. |
| `validation` | Zod schemas for request bodies/queries/params. |
| `interface/types` | TypeScript shapes for entities and DTOs. |

This is the **target principle**, not permission to create empty duplicate files — create a layer only when the module needs it.

## 5. Module Responsibilities (planned, mapped to assignment)

| Module | Planned endpoints (draft — none exist yet) | Assignment coverage |
|---|---|---|
| `auth` | `POST /api/auth/register`, `POST /api/auth/login`, session/me endpoint | Registration (default role `donor`, status `active`), login, Better Auth integration |
| `users` | `GET /api/users` (admin, filter by status, pagination), `PATCH /api/users/:id/status`, `PATCH /api/users/:id/role`, `GET/PATCH /api/users/me` | Profile (email immutable), block/unblock, make volunteer/admin |
| `donors` | `GET /api/donors/search?bloodGroup=&district=&upazila=` | Search page (results only after query) |
| `donation-requests` | `POST`, `GET /api/donation-requests` (mine/all/public-pending), `GET /:id`, `PATCH /:id`, `DELETE /:id`, `PATCH /:id/status`, `PATCH /:id/donate` | Create/edit/delete/view own requests, admin all-requests, volunteer status-only, donate modal (pending → inprogress), inprogress → done/canceled |
| `payments` | `POST /api/payments/checkout`, `GET /api/payments/me`, `GET /api/payments` (admin/volunteer stats), `POST /api/payments/webhook` | Funding page, give-fund, total funding stat |
| `chatbot` | `POST /api/chatbot` | AI chatbot (eligibility, preparation, process, aftercare + medical disclaimer) |

## 6. Database Connection and Collections (planned)

- Connection: official `mongodb` driver, `MongoClient` configured from `MONGODB_URI` + `DB_NAME`, established in `src/server.ts` before listening, with graceful shutdown.
- Collections expected (names to be confirmed when implemented — do not assume they already exist): `users`, `donationRequests`, `payments`/`funds`, `contacts`.
- Relationships: `donationRequests.requesterId` → `users._id`; `donationRequests.donorId` → `users._id` (set when donated); `payments.userId` → `users._id`.
- No migrations/seed files exist yet.

## 7. Authentication and Authorization (planned)

- **Registration defaults:** role `donor`, status `active`. Email verification, forgot/reset password, and social login are explicitly **not required** by the assignment — do not add them.
- **JWT** (`jsonwebtoken`) for protecting private APIs — an explicit assignment requirement (`JWT_SECRET` is already in `.env.example`).
- **Better Auth** (`better-auth` + MongoDB adapter) is the chosen session framework; the frontend counterpart (`better-auth`) is not installed yet either. Whichever combination is chosen, the contract is: cookie/session or Bearer token readable by both apps, surviving page reload.
- **Role-based access control:** `admin` (everything), `donor` (own profile + own requests), `volunteer` (view/filter all requests + update status only). Enforce **on the server** — hiding buttons in the UI is not authorization.
- **Blocked users** must be rejected from creating donation requests (and should be rejected from mutating endpoints generally).
- Admin bootstrap: the assignment says "make a user admin by editing from database" — there is no seed script; document the manual update once collections exist.

## 8. Middleware Responsibilities (planned)

| Middleware | Responsibility |
|---|---|
| CORS | Allow exactly `FRONTEND_URL` with credentials; must be configured before routes so preflight `OPTIONS` never 404s (assignment penalizes CORS errors in production). |
| `express.json` / raw body | JSON parsing; **the Stripe webhook route must use the raw body** for signature verification. |
| Auth (JWT/session) | Attach authenticated user to the request; reject unauthenticated calls with 401. |
| Role guard | Reject volunteer/donor calls to admin-only endpoints with 403. |
| Block-status guard | Reject mutation attempts by `blocked` users. |
| Validation | Run Zod schema; return 400 with field errors. |
| Error handler | Central `Error` → JSON response; never leak stack traces or secrets in production. |

## 9. API Endpoint Inventory

**Implemented (verified 2026-12-18):**

| Method | Path | Access | Response | File |
|---|---|---|---|---|
| GET | `/api/health` | public | `200` `{ success:true, data:{ status:"ok", database:"connected", uptimeSeconds, timestamp } }`; `503` `{ success:false, message:"Database unavailable" }` when the DB ping fails | `src/app.ts` |

Everything else is **Not Implemented** — no auth, users, donors, donation-requests, payments, chatbot, or contact endpoints exist. Any other endpoint list in this document is a plan (§23), not fact.

## 10. Request/Response Conventions (established in Phase 2)

Implemented in `src/utils/response.ts` and used by every handler — the frontend must match exactly:

- Success: `{ "success": true, "data": …, "meta"?: { total, page, limit, pages } }` via `sendSuccess(res, data, statusCode?, meta?)`.
- Errors: `{ "success": false, "message": …, "errors"?: { field: [messages] } }` via `sendError(res, message, statusCode?, errors?)`.
- HTTP status codes: 200/201 success, 400 validation/bad JSON, 401 unauthenticated, 403 forbidden/blocked, 404 not found, 500 unexpected (generic message only — details go to logs), 503 health degraded.

## 11. Validation and Error-Handling Strategy

- **Zod v4** schemas per module (`src/modules/<module>/validation.ts`). Validate body, params, and query.
- Reject unknown/extra fields where it matters (registration, payment).
- Central error-handling middleware so async errors in Express 5 reject into it automatically (Express 5 forwards rejected promises — no `express-async-errors` needed).
- Never return raw driver errors or internal messages to clients in production.
- `NODE_ENV=production` must hide stack traces.

## 12. Stripe Payment Architecture (only gateway; **not yet implemented**)

**Status:** the `stripe` npm package (v23.4.0) is installed, but **there is no payment code anywhere** — no checkout session, no webhook, no payment collection. This is a planned integration, isolated inside `src/modules/payments/`.

**Required secure flow (implement exactly this; do not trust the browser):**

1. Authenticated user submits a funding amount → backend validates amount (min/max, currency, numeric).
2. Backend creates a unique transaction/reference ID (e.g. `txn_<uuid>`).
3. Backend inserts a **pending** payment record in MongoDB (`status: pending`, `userId`, `amount`, `currency`, `transactionId`).
4. Backend creates a Stripe **Checkout Session** (`mode: "payment"`, `metadata.transactionId`) using `STRIPE_SECRET_KEY`.
5. Frontend receives the session URL and redirects the user to Stripe Checkout.
6. Stripe sends the event to the backend webhook endpoint; **signature verified with `STRIPE_WEBHOOK_SECRET` against the raw request body**.
7. Only after successful verification: mark the payment `paid` — **idempotently** (ignore/duplicate-handle events already processed; `checkout.session.completed` may be delivered more than once).
8. User views payment history (`GET` own records); admin/volunteer read aggregated totals for dashboard stats.

**Security rules:**
- Never mark a payment successful from a frontend redirect/callback or from `success_url` query params.
- Never expose `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` to the frontend; card data is never touched or stored by this app.
- Validate amount, currency, transaction ID, and record ownership on every write.
- Use Stripe **test mode** credentials (`sk_test_…`, `whsec_…`) for development/demo.
- Webhook route must be registered with `express.raw({ type: 'application/json' })` **before** the global JSON parser.

**Target environment variables:** `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PUBLISHABLE_KEY` (only if client-side elements are used — Checkout redirect does not need it), `STRIPE_CURRENCY=bdt`. Add them to `.env.example` when implemented; secret values live only in `.env`.

**SSLCommerz removal:** see §14. The assignment permits either gateway, but the developer has selected Stripe exclusively — no SSLCommerz SDK is installed and none may be added.

## 13. External Service Integrations

**ImageBB (avatar upload) — Not Implemented.**
`IMAGEBB_API_KEY` is declared in `.env.example`, and `multer` is installed, but no upload endpoint exists. Planned: accept multipart avatar (multer memory/disk), forward to ImageBB REST API server-side, store the returned URL on the user document. Keep the API key server-side.

**Google Gemini chatbot — Not Implemented.**
`@google/generative-ai` is installed and `GEMINI_API_KEY` is declared, but there is no chatbot module. Planned: `POST` a user question, call Gemini with a system prompt constraining answers to blood-donation basics (donor eligibility, preparation, donation process, aftercare) and instructing the model to always add a disclaimer to consult a qualified healthcare professional for personal medical advice. Must not expose the key to the frontend.

## 14. Environment Variables

From `.env.example` (template only — values are empty placeholders):

| Variable | Purpose | Status |
|---|---|---|
| `PORT` | Server port | declared |
| `NODE_ENV` | `development` / `production` | declared |
| `FRONTEND_URL` | Allowed CORS origin | declared |
| `MONGODB_URI` | MongoDB connection string | declared — **must stay in `.env` only** |
| `DB_NAME` | Database name | declared |
| `BETTER_AUTH_SECRET` | Better Auth secret | declared |
| `BETTER_AUTH_URL` | Better Auth base URL | declared |
| `JWT_SECRET` | JWT signing secret | declared |
| `IMAGEBB_API_KEY` | Avatar uploads | declared (optional until registration phase) |
| `GEMINI_API_KEY` | Chatbot | declared (optional until chatbot phase) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe payments | declared in `.env.example` (empty — required from the funding phase) |
| `STRIPE_CURRENCY` | Stripe currency | declared, defaults to `bdt` |

✅ **Resolved in Phase 2:** `SSLCOMMERZ_*` variables were **removed** from `.env.example` and from the local `.env`; the Stripe variables were added in their place. Environment values are validated at boot by `src/config/env.ts` (Zod) — invalid/missing required keys abort startup printing **only variable names and issue codes, never values**. Never commit `.env` (`.gitignore` already excludes `.env`, `.env.*`, and re-includes `.env.example`), and never paste real secrets into any documentation.

## 15. Development and Production Commands

**`package.json` scripts (implemented in Phase 2):**

```bash
npm run dev         # tsx watch src/server.ts (hot reload)
npm run build       # tsc -p tsconfig.json → dist/
npm run start       # node dist/server.js (production)
npm run type-check  # tsc --noEmit
npm test            # placeholder — still the create-default failing stub (no test framework yet)
```

**Verified 2026-12-18 (Phase 2):** `type-check` exit 0 · `build` exit 0 (`dist/` tree with `.js` + `.d.ts`) · `dev` starts, connects MongoDB, serves `GET /api/health` → 200 · `start` (production `dist/`) serves health → 200 · graceful `SIGTERM` → *Shutdown initiated → MongoDB connection closed → Shutdown complete* · env fail-fast exits 1 with key names only.

**`tsconfig.json` (updated in Phase 2):** `rootDir: ./src`, `outDir: ./dist`, `include: ["src"]`, `types: ["node"]` added; strict flags preserved (`strict`, `verbatimModuleSyntax`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`). With `module: nodenext` + ESM, **relative imports must carry the `.js` extension** (e.g. `import { env } from "./config/env.js"`).

**Note:** `eslint` is installed but has **no config file** and no `lint` script — do not add `lint` until a config exists (requires `@typescript-eslint` packages that are not installed; add only if/when linting is required).

## 16. Deployment Instructions

Not yet deployable — there is no server to run. When deploying, the production checklist (from the assignment) is:

- Server must run on production with **no CORS / 404 / 504 errors**.
- Configure `FRONTEND_URL` to the exact live frontend origin (scheme + host, no trailing slash).
- Set all secrets in the host's environment (never in the repo); `.env` must not be uploaded.
- Stripe webhook URL must point to the deployed `/api/payments/webhook` and the matching `STRIPE_WEBHOOK_SECRET` must be set.
- Health check route (e.g. `GET /api/health`) is recommended for monitoring.
- Ensure the frontend live link loads and reloads without errors on every route.

## 17. Existing Features — Implementation Status

| Feature / requirement | Status |
|---|---|
| Dependency installation (Express, MongoDB, Stripe, Zod, Better Auth, Gemini, …) | **Implemented** |
| `.env.example` template | **Implemented** (Stripe vars present, SSLCommerz removed — Phase 2) |
| Environment validation with Zod (fail-fast, safe messages) | **Implemented** (`src/config/env.ts`) |
| TypeScript configuration | **Implemented** (`rootDir`/`outDir`/`include`/`types=[node]`; `type-check` passes) |
| Package scripts (`dev`/`build`/`start`/`type-check`) | **Implemented** |
| Reusable MongoDB connection | **Implemented** (`src/config/database.ts`; ping verified) |
| Express app + server entry points | **Implemented** (`src/app.ts`, `src/server.ts`) |
| CORS for the real frontend origin | **Implemented** (`origin: FRONTEND_URL`, credentials on; preflight verified 204) |
| JSON + URL-encoded parsing (1 mb limit) | **Implemented** |
| Centralised error handling (ApiError / ZodError / parser / unknown) | **Implemented** (`src/middlewares/error-handler.ts`) |
| 404 handling | **Implemented** (`src/middlewares/not-found.ts`; envelope verified) |
| Health-check endpoint `GET /api/health` | **Implemented** (200 with DB ping; 503 when DB down) |
| Reusable API response format | **Implemented** (`src/utils/response.ts`) |
| Safe structured logging (redaction) | **Implemented** (`src/utils/logger.ts`; never logs the Mongo URI) |
| Graceful shutdown (SIGINT/SIGTERM + 10 s force-exit guard) | **Implemented** (verified in dev and production) |
| User registration & login | **Not Implemented** (Phase 3) |
| JWT verification of private APIs | **Not Implemented** (Phase 3) |
| Role-based authorization (admin/donor/volunteer) | **Not Implemented** (Phase 3) |
| Block/unblock user enforcement | **Not Implemented** (Phase 3) |
| Profile update (email immutable) | **Not Implemented** (Phase 3) |
| Donor search | **Not Implemented** (Phase 7) |
| Donation request CRUD + status transitions | **Not Implemented** (Phase 5) |
| Volunteer restricted permissions | **Not Implemented** (Phase 6) |
| Admin/volunteer dashboard statistics | **Not Implemented** (Phase 6) |
| Stripe checkout + webhook + funding history/stats | **Not Implemented** (Phase 8; SDK installed only) |
| ImageBB avatar upload | **Not Implemented** (registration phase) |
| Gemini chatbot | **Not Implemented** (Phase 9) |
| Contact form persistence | **Not Implemented** |
| Request rate limiting / security headers (`helmet`) | **Not Implemented** (hardening — add before deployment) |
| Tests | **Not Implemented** (no framework installed; `npm test` is the default failing stub) |
| ESLint config | **Not Implemented** (eslint installed, no config file) |
| README | **Not Implemented** |
| 12+ meaningful backend commits | **Not Implemented** (3 after Phase 2: `first commit`, Phase 1 docs, Phase 2 foundation) |

## 18. Assignment Requirement Traceability (full project table)

Source: the Blood Donation Application assignment text supplied with this task. **No assignment document file exists in the workspace** — verify against the original before implementing. `missing` = the file/module does not exist in the repository. Statuses: Implemented / Partially Implemented / Not Implemented / Needs Verification. **Evidence rule: a requirement is only "Implemented" when working code was inspected.**

| # | Requirement | Expected behavior | Frontend files | Backend files | Status |
|---|---|---|---|---|---|
| 1 | User roles (Donor / Admin / Volunteer) | Roles exist; default `donor` on registration; admin created by DB edit; volunteer sees only allowed actions | `components/auth/*` (missing), `app/dashboard/*` (missing) | `src/modules/users/*`, `src/middlewares/role-guard.ts` (missing) | Not Implemented |
| 2 | Registration | Fields: email, name, avatar (ImageBB), blood group, district, upazila, password, confirm_password; default role `donor`, status `active` | `app/register/page.tsx`, `lib/api.ts` (missing) | `src/modules/auth/{route,controller,service,repository,validation}` (missing) | Not Implemented |
| 3 | Login | Email + password; navigate to/from register page | `app/login/page.tsx` (missing) | `src/modules/auth/*` (missing) | Not Implemented |
| 4 | User profiles | View/update name, avatar, blood group, district, upazila; edit→save toggle; **email never editable** | `app/dashboard/profile/page.tsx` (missing) | `src/modules/users/*` (missing) | Not Implemented |
| 5 | Donor search | Blood group + district + upazila filter; **no results before submitting** | `app/search-donors/page.tsx`, district/upazila data (missing) | `src/modules/donors/*` (missing) | Not Implemented |
| 6 | Donation request management | Create/edit/delete own requests; pagination; filter by status; status flow `pending → inprogress → done/canceled`; inprogress shows donor name+email | `app/dashboard/create-donation-request/`, `app/dashboard/my-donation-requests/`, `app/dashboard/[id]/edit/`, `components/donation-request/*` (missing) | `src/modules/donation-requests/*` (missing) | Not Implemented |
| 7 | Public pending donation requests | Public page lists **pending** requests only: recipient name, location, blood group, date, time, view button | `app/blood-donation-requests/page.tsx` (missing) | public list endpoint (missing) | Not Implemented |
| 8 | Private request details + donate | All request info; private (not logged in → login page); donate modal with read-only donor name/email; confirm → status `inprogress` | `app/blood-donation-requests/[id]/page.tsx`, donate modal (missing) | donate endpoint (missing) | Not Implemented |
| 9 | Donor dashboard home | Welcome message with name; max **3 recent own** requests as table (hidden if none); "view my all request" button | `app/dashboard/page.tsx` (missing) | list endpoint (missing) | Not Implemented |
| 10 | Admin dashboard home | Welcome + 3 stat cards with icons: total users, total funding, total blood donation requests | `app/dashboard/page.tsx`, `components/dashboard/stat-card.tsx` (missing) | `src/modules/users`, `src/modules/payments` stats (missing) | Not Implemented |
| 11 | Volunteer dashboard | Home same as admin; all-requests page with filter; may **only** update donation status | `app/dashboard/page.tsx`, `app/dashboard/all-blood-donation-request/page.tsx` (missing) | role-guard + status-only service rules (missing) | Not Implemented |
| 12 | User management (admin) | All-users table (avatar, email, name, role, status), status filter, pagination, block/unblock, make volunteer, make admin (3-dot menu) | `app/dashboard/all-users/page.tsx` (missing) | `src/modules/users/*` admin endpoints (missing) | Not Implemented |
| 13 | Funding + Stripe | Give-fund button → Stripe Checkout (test mode); webhook signature verification; funding table (name, amount, date); totals on admin/volunteer dashboards | `app/funding/page.tsx`, give-fund dialog (missing) | `src/modules/payments/*` — `stripe@23.4.0` installed, no code | Not Implemented |
| 14 | AI blood donation chatbot | Answers eligibility, preparation, process, aftercare; always advises consulting a healthcare professional | chatbot widget/component (missing) | `src/modules/chatbot/*` — `@google/generative-ai` installed, no code | Not Implemented |
| 15 | Responsive public homepage | Navbar (logo, donation requests, login / avatar dropdown after auth), banner with "Join as a donor" + "Search Donors" buttons, featured section, contact form + number, footer | `app/page.tsx`, `components/site-header.tsx`, `components/site-footer.tsx` | n/a | Partially Implemented — static landing only; CTAs are `#` anchors, no auth-aware navbar, no contact form |
| 16 | Authentication & JWT security | JWT verification protects private APIs; session persists on reload; logged-in user is never redirected to login on private-route reload | auth provider/session layer (missing), `proxy.ts` (missing) | `src/middlewares/auth.ts`, `JWT_SECRET` declared in `.env.example` only | Not Implemented |
| 17 | Dashboard layout | Responsive **sidebar** layout (no top navbar), full width, works on mobile/tablet | `(dashboard)/layout.tsx` + sidebar component (missing) — sidebar CSS tokens already exist in `globals.css` | n/a | Not Implemented |
| 18 | Blocked-user enforcement | `blocked` users cannot create donation requests (and cannot mutate data) | n/a (UI must also hide/disable) | block-status guard middleware (missing) | Not Implemented |
| 19 | Input validation (both sides) | Zod validation on backend; form validation + confirm_password match on frontend | `react-hook-form`/`zod` not installed | `zod@4.6.7` installed, unused | Not Implemented |
| 20 | Design quality (light/dark, responsive, consistent) | Modern healthcare look, consistent headings/spacing/cards, themes, animations, mobile→desktop | `app/globals.css` tokens exist; no theme toggle, no animations | n/a | Partially Implemented |
| 21 | Loading / empty / error / success states | Skeletons, empty states, toast feedback on every data view | none exist | n/a | Not Implemented |
| 22 | Environment configuration | Frontend config via env vars; MongoDB credentials via env; no secrets in code | no `.env*` file, no `NEXT_PUBLIC_*` usage | `.env.example` (Stripe vars, SSLCommerz removed) + Zod validation in `src/config/env.ts` (Phase 2) | Partially Implemented — backend done; frontend env wiring pending |
| 23 | README (both repos) | Name, purpose, live URL, key features, npm packages | `README.md` = create-next-app default | no README | Not Implemented |
| 24 | Commit history | ≥20 meaningful frontend commits, ≥12 backend commits, descriptive messages | 3 commits (first, Phase 1 docs, Phase 2 docs) | 3 commits (first, Phase 1 docs, Phase 2 foundation) | Not Implemented (below minimums) |
| 25 | Production deployment | Live link works, no CORS/404/504, no errors on reload from any route | not deployed (no live URL supplied) | not deployable (no server) | Needs Verification |
| 26 | District / upazila data | Bangladesh districts & upazilas from github.com/nuhil/bangladesh-geocode | not present | not present | Not Implemented |

**Assignment items intentionally out of scope (explicitly excluded by the developer/task):** email verification, forgot/reset password, social login, SSLCommerz. The assignment permits Stripe *or* SSLCommerz — **Stripe is the exclusive choice here**.

## 19. Known Issues and Pending Tasks

1. **All feature modules are still pending** — auth, users, donors, donation-requests, payments, chatbot, dashboard (Phases 3–9). Only the foundation in §4 exists.
2. **Commit history is at 3/12 after Phase 2** (`first commit`, Phase 1 docs, Phase 2 foundation). The assignment requires ≥12 meaningful, descriptively-messaged commits; commit incrementally with every phase and never commit broken work. `.env` must stay untracked forever.
3. **`npm test` is still the create-default failing stub** — no test framework is installed; add one (e.g. Vitest + supertest) when writing the first real tests.
4. **`JWT_SECRET` is empty** in the local `.env` — required (and validated) once Phase 3 auth lands.
5. **No ESLint config** despite `eslint` being installed (no `lint` script either — see §15).
6. **No README** for this repository.
7. **Security hardening still missing:** rate limiting on login, security headers (`helmet`), access logging, and request-size tuning beyond the 1 mb body cap. Health check, CORS, and the central error handler are done.
8. **No tests and no test framework installed.**
9. **Assignment delivery items pending:** production deployment, live URL, no CORS/404/504 in production, admin credentials for submission, README.

## 20. Testing Instructions

No test framework is installed yet (`npm test` is the default failing stub). Verification actually performed for Phase 2 (repeat after any foundation change):

1. `npm run type-check` → exit 0 (no errors).
2. `npm run build` → exit 0; `dist/` contains `.js` + `.d.ts` for every source file.
3. `npm run dev` → logs `MongoDB connected` + `Server started`; then:
   - `curl localhost:5000/api/health` → `200` with `"database":"connected"`;
   - `curl localhost:5000/does-not-exist` → `404` with the error envelope;
   - `curl -X POST -H 'Content-Type: application/json' -d '{bad' …` → `400 "Invalid JSON payload"`;
   - `curl -X OPTIONS -H 'Origin: http://localhost:3000' …` → `204` with `Access-Control-Allow-Origin` + `Access-Control-Allow-Credentials: true`.
4. `SIGTERM` the process → logs `Shutdown initiated` → `MongoDB connection closed` → `Shutdown complete`, port released.
5. `MONGODB_URI="" npm run dev` → exits 1 printing only `MONGODB_URI:too_small` (no values leaked).
6. `npm run start` (production `dist/`) → health `200`, 404 works, graceful shutdown works.

When feature modules arrive, add: unauthenticated request to a protected route → `401`; donor role hitting an admin route → `403`; blocked user creating a donation request → rejected; invalid body → `400` with field errors; Stripe CLI webhook replay → payment updated exactly once. Then introduce a real test framework rather than curl scripts.

## 21. Coding Standards

- **Modular architecture is mandatory** (§4): `route → controller → service → repository → database`. Never put business logic in routes or MongoDB queries in controllers.
- TypeScript strict mode is on; keep `verbatimModuleSyntax`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`.
- ESM only (`"type": "module"`) — use `import`/`export`, and with `module: nodenext` use explicit `.js` extensions on relative imports in emitted code.
- Validate every input with Zod; handle every error through the central error handler.
- Never log or return secrets; never hardcode credentials, URLs, or fake production data.
- Keep each module self-contained: its own route/controller/service/repository/validation/types.
- Avoid unnecessary dependencies; reuse what is already installed (Express 5, mongodb driver, Zod 4, Stripe SDK).
- Follow the naming already chosen for modules and files; keep endpoints consistent (`/api/<resource>`).
- Update this AGENTS.md whenever architecture, endpoints, env vars, or status change.

---

## 22. Phase 1 Audit Findings (2026-12-18)

> **Phase 2 updates to this snapshot:** resolved — "no runnable scripts", "tsconfig include/rootDir/outDir/types", "SSLCommerz variables in `.env.example`/`.env`", "no source code" (foundation now exists, see §17/§25), "no health check / error handler / CORS". Still open — no ESLint config, no tests, no rate limiting/`helmet`, no webhook verification.

### 22.1 Existing functionality (verified working)
- Nothing runnable: no server, no scripts, no source. What exists and is correct: installed dependencies consistent with `package.json`, strict `tsconfig.json`, `.gitignore` that excludes `.env`, `.env.example` template.
- Git: repository initialized, 1 baseline commit (`1d8a44a first commit`), remote `origin` → `https://github.com/shahidul91325/Blood-Donation-Backend.git`, 5 tracked files, `.env` confirmed not tracked.
- `npx tsc --noEmit` fails with `TS18003: No inputs were found` — expected until `src/` exists.

### 22.2 Broken or incomplete features
- `.env.example`/`.env` still declare obsolete `SSLCOMMERZ_*` variables while the exclusive gateway is Stripe → template misleads developers (§14 action item).
- `package.json` `test` script is the failing create-default; no `dev`/`build`/`start`/`typecheck`/`lint`.
- `tsconfig.json`: no `include`/`rootDir`/`outDir`, `"types": []` excludes Node globals — type-checking real code will require adjusting this (keeping strict flags).
- ESLint installed with no config file.

### 22.3 Frontend ↔ backend API mismatches
No endpoint exists on either side (frontend has zero API calls), so there is **no runtime mismatch yet — and no contract either**. This is the highest integration risk: the contract must be fixed **before** Phase 2 coding (see §23) and both sides must share identical TypeScript types for roles, statuses, entities, and the response envelope. When integration starts, verify every frontend call against §23 and update both AGENTS.md files on any change.

### 22.4 Missing security controls (backend scope)
- No authentication/authorization at all (no JWT verification, no role guard, no block-status guard) — the single biggest gap; assignment requires backend enforcement.
- No CORS configuration (`cors` installed, unused) → guaranteed production CORS failure until `FRONTEND_URL` is applied in `app.ts`.
- No input validation (Zod installed, unused) and no request size limits (`express.json`/`multer` limits undefined).
- No centralized error handler → future risk of leaking stack traces/internal errors.
- No rate limiting on login (brute-force risk) and no security headers (no `helmet` installed).
- No Stripe webhook signature verification (no webhook exists yet); no idempotency keys on payments.
- No health endpoint, no graceful shutdown, no request logging strategy.
- Secrets handling is correct today (`.env` gitignored and untracked) but must stay that way; SSLCommerz vars must be purged from templates.

## 23. Proposed API Contract (plan — implement module by module in Phases 3–9)

> This is a **plan**, not an existing API. Only `GET /api/health` exists today (§9). Nothing else below has been built. Adjust here and in the frontend AGENTS.md §21.3 together if requirements change; the response envelope in §10 is already implemented and must be used.

- **Base path:** `/api`. Auth: Better Auth session cookie for the app + JWT bearer verification for protected APIs (assignment requires JWT). CORS: single origin `FRONTEND_URL`, credentials enabled.
- **Envelope:** success `{ "success": true, "data": … }`; error `{ "success": false, "message": string, "errors"?: Record<string,string[]> }`. HTTP: 200/201, 400 validation, 401 unauthenticated, 403 forbidden/blocked, 404, 500.
- **Pagination/filter:** `?page=1&limit=10&status=pending|inprogress|done|canceled` → `data` + `meta { total, page, pages }`.
- **Shared enums:** roles `admin|volunteer|donor`; user status `active|blocked`; blood groups `A+ A- B+ B- AB+ AB- O+ O-`; request status `pending|inprogress|done|canceled`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | public | create user (role `donor`, status `active`) |
| POST | `/api/auth/login` | public | issue session/JWT |
| GET | `/api/auth/me` | authenticated | current user (id, name, email, avatar, role, status, blood group, district, upazila) |
| PATCH | `/api/users/me` | authenticated | update profile (**email excluded server-side**) |
| GET | `/api/donors/search` | public | `bloodGroup`, `district`, `upazila` → donor cards |
| POST | `/api/donation-requests` | active users only | create (`status: pending` server-set) |
| GET | `/api/donation-requests/mine` | authenticated | own list, pagination + status filter |
| GET | `/api/donation-requests/public` | public | pending-only list |
| GET | `/api/donation-requests/:id` | authenticated | full details |
| PATCH | `/api/donation-requests/:id` | owner | edit |
| DELETE | `/api/donation-requests/:id` | owner/admin | delete |
| PATCH | `/api/donation-requests/:id/status` | owner/admin/volunteer | `inprogress→done/canceled`, admin any allowed transition |
| PATCH | `/api/donation-requests/:id/donate` | authenticated | `pending→inprogress`, record donor |
| GET | `/api/users` | admin | list + status filter + pagination |
| PATCH | `/api/users/:id/status` | admin | block/unblock |
| PATCH | `/api/users/:id/role` | admin | make volunteer/admin |
| GET | `/api/stats` | admin/volunteer | total users, total funding, total requests (+ optional daily/weekly/monthly series) |
| POST | `/api/payments/checkout` | authenticated | amount → pending record → Stripe Checkout session URL |
| POST | `/api/payments/webhook` | Stripe | raw body + signature → idempotent status update |
| GET | `/api/payments/me` | authenticated | own funding history |
| GET | `/api/payments` | admin/volunteer | all funds + totals |
| POST | `/api/chatbot` | public/authenticated | `{ message }` → Gemini reply with medical disclaimer |
| POST | `/api/contacts` | public | contact form submission |
| GET | `/api/health` | public | liveness |

## 24. Implementation Roadmap (established in Phase 1)

Order is deliberate; do not start a phase before the previous one is verified (checks green + AGENTS.md updated + conventional commit created).

| Phase | Scope | Key outputs |
|---|---|---|
| **1** | Audit & architecture documentation (this phase) | Both AGENTS.md updated, traceability table, API contract, roadmap — **done** |
| **2** | Backend foundation | `src/` modular skeleton, config + env validation, Mongo connection, `app.ts`/`server.ts`, CORS, central error handler, Zod helper, `/api/health`, npm scripts, ESLint config, `.env.example` → Stripe vars — **done (Phase 2, minus ESLint config which needs new dependencies)** |
| **3** | Auth & users | Better Auth + JWT, register/login/me, roles/status, block guard, profile update (email immutable), admin bootstrap via DB |
| **4** | Frontend foundation | Design system, theme toggle, API client + shared types, auth-aware navbar, dashboard sidebar, register/login, reload-safe private routes |
| **5** | Donation requests | Module (CRUD, status transitions, volunteer rules, pagination/filter) + donor dashboard + public list/details + donate modal |
| **6** | Admin & volunteer | Stats, all-users management, all-blood-donation-request, role-restricted permissions, charts |
| **7** | Search + location data | `donors` module + bangladesh-geocode dataset |
| **8** | Funding (Stripe) | checkout → webhook (raw body + signature) → idempotent update → history/totals + funding page |
| **9** | AI chatbot | Gemini module + disclaimer prompt + widget |
| **10** | Polish & delivery | States/animations, READMEs, optional extras, deployment, commit audit (≥20/≥12), acceptance pass |

**Phase exit checklist (every phase):** type-check (and lint/tests once configured) → update AGENTS.md status tables → `git status` → `git diff` → stage only relevant files (never `.env`, `node_modules`, `dist`) → conventional commit → verify `git log -1 --oneline` + `git status` → report changed files, check results, commit hashes, remaining issues. **Never push unless explicitly asked.**

## 25. Phase 2 — Backend Foundation (2026-12-18)

**Implemented (all verified):**

| Area | File(s) |
|---|---|
| ES modules + NodeNext (`rootDir`/`outDir`/`include`/`types`) | `tsconfig.json` |
| Scripts: `dev` / `build` / `start` / `type-check` | `package.json` |
| Zod env validation, fail-fast, values never printed | `src/config/env.ts` |
| Reusable MongoDB connection (connect / get / ping / close) | `src/config/database.ts` |
| Express app factory: CORS → JSON + urlencoded (1 mb) → routes → 404 → error handler | `src/app.ts` |
| Server bootstrap + graceful shutdown (SIGINT/SIGTERM, 10 s force-exit guard) + unhandled rejection/exception handlers | `src/server.ts` |
| Central error handler (ApiError, ZodError → 400 field errors, body-parser → 400, unknown → generic 500) | `src/middlewares/error-handler.ts` |
| 404 handler | `src/middlewares/not-found.ts` |
| Response envelope (`sendSuccess` / `sendError` / `PaginationMeta`) | `src/utils/response.ts` |
| `ApiError` + factories | `src/utils/api-error.ts` |
| Structured JSON logger with sensitive-key redaction | `src/utils/logger.ts` |
| `GET /api/health` (200 + DB ping, 503 when DB down) | `src/app.ts` |
| `.env.example`: SSLCommerz removed, Stripe added; local `.env` updated the same way (never committed) | `.env.example`, `.env` |

**Verification results:** `type-check` ✅ · `build` ✅ · `dev` ✅ · health `200 {"database":"connected"}` ✅ · 404 envelope ✅ · invalid JSON `400` ✅ · CORS preflight `204` with correct origin/credentials ✅ · graceful `SIGTERM` shutdown ✅ (dev + production) · env fail-fast exit 1 with key names only ✅ · direct Mongo ping 905 ms ✅.

**Deliberately NOT done (no business features):** no modules, routes for business entities, validations for entities, types/constants folders, ESLint config (needs new deps), tests (needs framework), rate limiting/helmet.

**Commit:** `chore: configure backend modular foundation` (see `git log`).

## Instructions for Future AI Agents

Read this file **before** changing anything in this repository.

1. Understand the current state first: there is no `src/` yet — build new code in the modular layout of §4 rather than dumping files at the root.
2. Explain your implementation plan and list the files you will change before writing code; then implement the smallest complete solution and verify it.
3. Follow `route → controller → service → repository` separation; keep Stripe logic isolated in `modules/payments`.
4. Preserve existing working functionality and avoid unrelated changes.
5. Do not add dependencies unless required; do not add SSLCommerz under any circumstances; Stripe is the only gateway.
6. Never expose or commit secrets — only `.env.example` placeholders belong in Git.
7. Use TypeScript properly; validate inputs; return structured, safe errors.
8. Enforce authorization on the server for every protected endpoint (role + block status), not only in the frontend.
9. Run `npx tsc --noEmit` (and lint/tests once configured) before declaring work done; report real results.
10. Update this AGENTS.md whenever modules, endpoints, environment variables, or implementation status change — and keep the requirement traceability table (§18) honest.
