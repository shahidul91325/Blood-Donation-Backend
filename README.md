# Blood Donation Application — Backend

REST API for the Blood Donation Application, connecting voluntary blood donors with people and hospitals that need blood.

## Project Overview

This backend is an Express 5 application written in TypeScript with a modular architecture (`route → controller → service → repository`). It uses MongoDB (native driver, no ODM) for data persistence and provides authentication, user management, donation request lifecycle, funding via Stripe, donor search, and an AI chatbot.

The backend serves as the API for the companion frontend repository (`blood-donation-frontend`). It is designed to run as a Node.js server locally and as a serverless function on Vercel via `src/index.ts`.

**Companion repository:** `blood-donation-frontend` (separate repository)

## Project Purpose

Provide a secure, role-based API that connects voluntary blood donors with people and hospitals that need blood through:

- User registration and authentication with roles (admin, volunteer, donor).
- Full donation request lifecycle (pending → inprogress → done/canceled).
- Donor search by blood group, district, and upazila.
- Financial contributions via Stripe checkout and webhook verification.
- AI-powered blood donation Q&A via Google Gemini.
- Public contact form submission.

## Live API URL

Not provided

## Key Backend Features

| Feature | Description |
|---|---|
| User Authentication | Registration and login with Better Auth, JWT-based session management, httpOnly session cookies |
| Role-Based Access Control | Three roles (admin, volunteer, donor) with server-enforced permissions |
| User Management | Profile updates, admin block/unblock, role promotion/demotion |
| Donation Request System | Full CRUD with status workflow (pending → inprogress → done/canceled), atomic donate operation |
| Donor Search | Search by blood group, district, and upazila across 64 districts and 495 upazilas |
| Stripe Payments | Checkout session creation, webhook signature verification, idempotent payment processing |
| AI Chatbot | Google Gemini-powered Q&A about blood donation eligibility, preparation, process, and aftercare |
| Contact Form | Public contact message submission |
| Health Check | DB-free root route and database-aware `/api/health` endpoint |
| Rate Limiting | Separate limiters for auth and general API requests |
| Security Headers | lusca-based headers (CSP, X-Frame-Options, etc.) |

## Backend Architecture

The backend follows a modular, layered architecture where each concern has a dedicated file:

```
route → controller → service → repository → database
```

| Layer | Responsibility |
|---|---|
| `route.ts` | Declare endpoint paths, HTTP methods, wire validation + controller. No business logic. |
| `controller.ts` | Handle request/response, call service methods, return formatted responses. |
| `service.ts` | Contain business logic, orchestrate repository calls, enforce rules. |
| `repository.ts` | Perform MongoDB CRUD operations. |
| `validation.ts` | Zod schemas for request validation. |
| `interface.ts` | TypeScript interfaces for module data shapes. |

### Entry Points

| File | Purpose |
|---|---|
| `src/index.ts` | Express application module. Creates and configures the Express app (CORS, parsers, routes, error handling) and default-exports it. This is the Vercel serverless entry point. Does **not** start a listener or connect to MongoDB under Vercel. |
| `src/server.ts` | Local server startup module. Imports the app from `src/index.ts`, connects to MongoDB, starts the listener, and handles graceful shutdown. Skips listener/bootstrap when `VERCEL=1`. |

## Project Folder Structure

```
blood-donation-backend/
├── README.md
├── package.json
├── package-lock.json
├── tsconfig.json
├── .env.example
├── .env (gitignored — never commit)
├── .gitignore
├── src/
│   ├── config/
│   │   ├── env.ts            # Zod-validated environment variables (fail-fast)
│   │   └── database.ts       # MongoDB connection (cached singleton)
│   ├── middlewares/
│   │   ├── error-handler.ts  # Centralized error handling
│   │   ├── not-found.ts      # 404 handler
│   │   ├── require-active.ts # Blocks blocked users
│   │   ├── require-auth.ts   # JWT verification middleware
│   │   ├── require-role.ts   # Role-based authorization
│   │   └── rate-limit.ts     # Request rate limiters
│   ├── modules/
│   │   ├── auth/             # register, login, logout, /auth/me
│   │   ├── users/            # profile, admin user management
│   │   ├── donors/           # donor search
│   │   ├── donation-requests/# CRUD, status workflow, donate
│   │   ├── payments/         # Stripe checkout, webhook, funding
│   │   ├── chatbot/          # Gemini AI Q&A
│   │   ├── contacts/         # contact form
│   │   └── dashboard/        # statistics
│   ├── types/
│   │   └── express.d.ts      # Express Request augmentation
│   ├── utils/
│   │   ├── api-error.ts      # ApiError class + helpers
│   │   ├── cookie.ts         # Session cookie helpers
│   │   ├── logger.ts         # Structured JSON logger (secret redaction)
│   │   ├── mongo-id.ts       # MongoDB ObjectId helpers
│   │   └── response.ts       # Response helpers + pagination meta
│   ├── index.ts              # Express app factory (Vercel entry)
│   └── server.ts             # Local bootstrap (listen + graceful shutdown)
└── dist/                     # Build output (gitignored)
```

## Technologies and Dependencies

| Package | Version | Purpose |
|---|---|---|
| Express | ^5.3.0 | HTTP framework |
| MongoDB (native driver) | ^7.10.1 | Database (no ODM) |
| Better Auth | ^1.7.30 | Authentication framework |
| jsonwebtoken | ^9.0.3 | JWT tokens |
| Zod | ^4.6.7 | Input validation |
| Stripe | ^23.4.0 | Payment processing (test mode) |
| @google/generative-ai | ^0.24.1 | Google Gemini AI chatbot |
| bcryptjs | ^3.0.3 | Password hashing |
| multer | ^2.5.0 | File uploads |
| cors | ^2.8.6 | Cross-origin resource sharing |
| lusca | ^1.7.0 | Security headers |
| express-rate-limit | ^8.7.6 | Rate limiting |
| dotenv | ^18.0.10 | Environment loading |
| TypeScript | ^5.8.2 | Type safety |
| tsx | ^4.23.16 | TypeScript execution (dev) |
| eslint | ^10.17.0 | Linting |

**Not used:** Mongoose, SSLCommerz SDK, test frameworks, job schedulers, cookie-parser.

## Authentication and Authorization

### Authentication Flow

1. **Registration:** User submits email, name, password, blood group, district, upazila, and optional avatar. Password is hashed with bcryptjs. User is created with `role: "donor"` and `status: "active"`. Better Auth issues a JWT session and sets the `bd_token` httpOnly cookie.
2. **Login:** Email and password are verified via bcryptjs comparison. On success, a JWT is issued and the `bd_token` cookie is set.
3. **Session verification:** `requireAuth` middleware reads the `bd_token` cookie or `Authorization: Bearer` header, verifies the JWT, and attaches the user to the request.
4. **Logout:** `POST /api/auth/logout` clears the session cookie.

### Cookie Configuration

| Attribute | Value |
|---|---|
| Name | `bd_token` |
| HttpOnly | Yes |
| Path | `/` |
| SameSite | `None` |
| Secure | Yes |
| Max-Age | 7 days |

### Authorization Middleware

| Middleware | Purpose |
|---|---|
| `requireAuth` | Verifies JWT session; returns 401 if unauthenticated |
| `requireActive` | Blocks users with `status: "blocked"`; returns 403 |
| `requireRole(role)` | Restricts access to specified role(s); returns 403 |

## User Roles and Permissions

| Role | Default on Registration | Capabilities |
|---|---|---|
| **Donor** | Yes | Create and manage own donation requests; view public requests; donate to others' requests; update own profile. |
| **Volunteer** | No | View all donation requests; update request status (done/canceled). Cannot manage users or edit other request details. |
| **Admin** | No (manual DB edit) | Full platform access: manage all users (block/unblock, change roles), view and manage all donation requests, access dashboard statistics. |

| Status | Default | Meaning |
|---|---|---|
| `active` | Yes | Full access to all features. |
| `blocked` | No | Cannot create donation requests; restricted actions. |

### Status Workflow

```
pending → inprogress → done
pending → inprogress → canceled
```

Done/Cancel actions are only available when status is `inprogress`.

## API Modules and Available Endpoints

All paths are prefixed with `/api`.

### Authentication

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register new user |
| POST | `/auth/login` | Public | Login |
| POST | `/auth/logout` | Auth | Logout |
| GET | `/auth/me` | Auth | Current user session |

### Users

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/users/me` | Auth | Get own profile |
| PATCH | `/users/me` | Auth + Active | Update own profile (email not editable) |
| GET | `/users` | Auth + Active + Admin | List all users (paginated) |
| PATCH | `/users/:id/status` | Auth + Active + Admin | Block/unblock user |
| PATCH | `/users/:id/role` | Auth + Active + Admin | Change user role |

### Donors

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/donors/search` | Public | Search donors by blood group, district, upazila |

### Donation Requests

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/donation-requests` | Auth + Active | Create request (default status: pending) |
| GET | `/donation-requests/mine` | Auth | List own requests (paginated, filterable) |
| GET | `/donation-requests/public` | Public | List pending requests only |
| GET | `/donation-requests/all` | Auth + Active + Admin/Volunteer | List all requests |
| GET | `/donation-requests/:id` | Auth | Get request details |
| PATCH | `/donation-requests/:id` | Auth + Owner | Edit request |
| DELETE | `/donation-requests/:id` | Auth + Owner/Admin | Delete request |
| PATCH | `/donation-requests/:id/status` | Auth + Active | Update status (done/canceled) |
| PATCH | `/donation-requests/:id/donate` | Auth + Active | Volunteer to donate (pending → inprogress) |

### Payments

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/payments/checkout` | Auth + Active | Create Stripe checkout session |
| POST | `/payments/webhook` | Stripe signature | Handle Stripe webhook events |
| GET | `/payments` | Auth | List own payment history |
| GET | `/payments/total` | Public | Get total funding raised |

### Dashboard

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/dashboard/stats` | Auth + Active + Admin/Volunteer | Dashboard statistics (users, funding, requests) |

### Chatbot

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/chatbot` | Public | AI-powered blood donation Q&A (Gemini) |

### Contacts

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/contacts` | Public | Submit contact form message |

### Health

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | Health check (database-aware) |
| GET | `/` | Public | DB-free status response |

## API Request/Response Examples

### Response Format

All API responses follow this structure:

```json
{
  "success": true,
  "data": { ... },
  "message": "Operation successful",
  "meta": { "page": 1, "limit": 10, "total": 25, "pages": 3 }
}
```

Error responses:

```json
{
  "success": false,
  "message": "Error description",
  "errors": { "field": ["error message"] }
}
```

### Example: Registration Request

```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securePassword123",
  "confirm_password": "securePassword123",
  "bloodGroup": "O+",
  "district": "Dhaka",
  "upazila": "Dhaka"
}
```

### Example: Login Request

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "securePassword123"
}
```

### Example: Create Donation Request

```http
POST /api/donation-requests
Content-Type: application/json
Cookie: bd_token=<jwt>

{
  "recipientName": "Jane Smith",
  "recipientDistrict": "Dhaka",
  "recipientUpazila": "Dhaka",
  "hospitalName": "Dhaka Medical College",
  "fullAddress": "123 Main Road, Dhaka",
  "bloodGroup": "A+",
  "donationDate": "2026-12-25",
  "donationTime": "10:00",
  "requestMessage": "Urgent need for surgery"
}
```

## MongoDB Database Configuration

- **Driver:** MongoDB native driver (no Mongoose/ODM).
- **Connection:** Cached singleton with shared in-flight promise; failure cleanup resets client state.
- **Collections:** `users`, `donationRequests`, `payments`, `contacts`.
- **Health check:** `pingDatabase()` verifies connectivity; `/api/health` returns `503` when database is unavailable.
- **Connection string:** Provided via `MONGODB_URI` environment variable.
- **Database name:** Provided via `DB_NAME` environment variable.

## Stripe Payment Integration

- **Gateway:** Stripe (test mode).
- **Checkout:** `POST /api/payments/checkout` creates a Stripe checkout session and returns a redirect URL.
- **Webhook:** `POST /api/payments/webhook` verifies Stripe signature and records successful payments idempotently.
- **Duplicate prevention:** Webhook processing checks for existing session IDs to avoid duplicate records.
- **Currency:** Configured via `STRIPE_CURRENCY` (default: `bdt`).
- **Secret keys:** Stored in environment variables only; never exposed to frontend.

## Gemini AI Chatbot Integration

- **Provider:** Google Gemini via `@google/generative-ai`.
- **Endpoint:** `POST /api/chatbot` (public).
- **Purpose:** Answer questions about donor eligibility, donation preparation, the donation process, and aftercare.
- **API key:** Stored in `GEMINI_API_KEY` environment variable (backend only).
- **Frontend:** Displays a healthcare professional disclaimer; no API key exposed to browser.

## Image Upload Configuration

- **Provider:** ImageBB.
- **Purpose:** Avatar uploads during registration.
- **API key:** Stored in `IMAGEBB_API_KEY` environment variable (backend only).
- **Frontend:** Displays uploaded avatar in profile and search results.

## Environment Variables

| Variable | Required | Description | Example |
|---|---|---|---|
| `PORT` | Yes | Server port | `5000` |
| `NODE_ENV` | Yes | Environment (`development` or `production`) | `development` |
| `MONGODB_URI` | Yes | MongoDB connection string | `mongodb://...` |
| `DB_NAME` | Yes | Database name | `blood-donation` |
| `FRONTEND_URL` | Yes | Frontend URL for CORS | `http://localhost:3000` |
| `BETTER_AUTH_SECRET` | Yes | Better Auth secret key | `<secret>` |
| `BETTER_AUTH_URL` | Yes | Backend URL for Better Auth | `http://localhost:5000` |
| `STRIPE_SECRET_KEY` | No | Stripe secret key (test mode) | `sk_test_...` |
| `STRIPE_WEBHOOK_SECRET` | No | Stripe webhook endpoint secret | `whsec_...` |
| `STRIPE_CURRENCY` | No | Currency code | `bdt` |
| `GEMINI_API_KEY` | No | Google Gemini API key | `<secret>` |
| `IMAGEBB_API_KEY` | No | ImageBB API key for avatars | `<secret>` |

**Note:** Never commit `.env`. Copy `.env.example` to `.env` locally and fill in your values. Secret values must not be exposed in documentation or source control.

## Installation and Local Development

```bash
# Clone the repository
git clone https://github.com/shahidul91325/Blood-Donation-Backend.git
cd blood-donation-backend

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env and set all required values (see table above)

# Start development server
npm run dev

# The API runs on http://localhost:5000
```

## Build and Production Commands

| Command | Description |
|---|---|
| `npm run dev` | Start development server with tsx watch (port 5000) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run start` | Run production build from `dist/` |
| `npm run type-check` | Type-check without emitting (`tsc --noEmit`) |
| `npm test` | Placeholder (no test framework configured) |

### Entry Point Differences

- **`src/index.ts`**: Express application factory. Builds and configures the app, default-exports it. Used by Vercel as the serverless entry point. Does not start a listener under Vercel.
- **`src/server.ts`**: Local bootstrap. Imports the app from `index.ts`, connects to MongoDB, starts `app.listen(PORT)`, and registers graceful shutdown handlers for `SIGTERM`/`SIGINT`. Skips listener/bootstrap when `VERCEL=1`.

## Deployment Instructions

1. Set all required environment variables in your deployment platform (see Environment Variables table).
2. Ensure MongoDB Atlas allows egress from your deployment platform's IP ranges.
3. Set `FRONTEND_URL` to your production frontend URL for CORS.
4. Set `NODE_ENV=production`.
5. Deploy `src/index.ts` as the serverless entry point (Vercel zero-config Express).
6. Verify `GET /` and `GET /api/health` respond correctly after deployment.

**Note:** No `vercel.json` is present; deployment relies on Vercel's zero-config Express detection of `src/index.ts`.

## Security Measures

| Control | Implementation |
|---|---|
| Password hashing | bcryptjs (salted hashes) |
| Session cookie | httpOnly, SameSite=None, Secure |
| CORS | Configured with `credentials: true` and frontend origin |
| Rate limiting | Auth: 20 requests/15min; API: 100 requests/1min |
| Security headers | lusca (CSP, X-Frame-Options, X-Content-Type-Options, etc.) |
| JWT verification | `requireAuth` middleware on all protected routes |
| Role-based access | `requireRole` middleware for admin/volunteer routes |
| Active status guard | `requireActive` blocks blocked users |
| Ownership validation | Edit/delete restricted to request owner or admin |
| Input validation | Zod schemas on all mutating endpoints |
| Webhook signature | Stripe webhook secret verification |
| Idempotent webhook | Duplicate session ID prevention |
| Secret redaction | Logger redacts sensitive keys in error output |
| No secrets in responses | User password hashes never returned |

## Error Handling and Validation

- **Centralized error handler:** `src/middlewares/error-handler.ts` catches `ApiError`, Zod validation errors, body-parser errors, and unknown errors, returning appropriate HTTP status codes.
- **404 handler:** `src/middlewares/not-found.ts` forwards unmatched routes as `ApiError`.
- **Validation:** Zod schemas validate all request bodies and query parameters; validation errors return `400` with field-level details.
- **Authentication errors:** Missing or invalid tokens return `401 Unauthorized`.
- **Authorization errors:** Insufficient role or blocked status return `403 Forbidden`.
- **Not found:** Missing resources return `404 Not Found`.
- **Database unavailable:** `/api/health` and `/api/*` routes return `503 Service Unavailable` when MongoDB cannot be reached.
- **Root route:** `GET /` is DB-free and always returns `200` even when the database is down.

---

Built with Express 5, TypeScript, MongoDB, and Better Auth.
