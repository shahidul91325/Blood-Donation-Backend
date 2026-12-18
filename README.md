# Blood Donation Application — Backend

REST API for the Blood Donation Application, connecting voluntary blood donors with people and hospitals that need blood.

## Purpose

This backend provides authentication, user management, donation request lifecycle, funding via Stripe, donor search, and an AI chatbot for blood donation questions. It serves as the API for the companion [frontend application](https://github.com/shahidul91325/Blood-Donation-Frontend).

## Key Features

- **User Authentication** — Registration and login with Better Auth, JWT-based session management, cookie auth with httpOnly tokens
- **Role-Based Access Control** — Three roles (admin, volunteer, donor) with server-enforced permissions
- **User Management** — Profile updates, admin block/unblock, role promotion/demotion
- **Donation Request System** — Full CRUD with status workflow (pending → inprogress → done/canceled), atomic donate operation
- **Donor Search** — Search by blood group, district, and upazila across 64 districts and 495 upazilas
- **Stripe Payments** — Checkout session creation, webhook signature verification, idempotent payment processing
- **AI Chatbot** — Google Gemini-powered Q&A about blood donation eligibility, preparation, process, and aftercare
- **Contact Form** — Public contact message submission

## Tech Stack

| Package | Version | Purpose |
|---|---|---|
| Express | 5.3.0 | HTTP framework |
| MongoDB (native driver) | 7.10.1 | Database |
| Better Auth | 1.7.30 | Authentication |
| jsonwebtoken | 9.0.3 | JWT tokens |
| Zod | 4.6.7 | Input validation |
| Stripe | 23.4.0 | Payment processing |
| @google/generative-ai | 0.24.1 | AI chatbot |
| bcryptjs | 3.0.3 | Password hashing |
| multer | 2.5.0 | File uploads |
| TypeScript | 7.1.2 | Type safety |

## Getting Started

```bash
npm install
cp .env.example .env   # Fill in your values
npm run dev             # Start development server (port 5000)
```

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `PORT` | Yes | Server port (default: 5000) |
| `NODE_ENV` | Yes | `development` or `production` |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `DB_NAME` | Yes | Database name |
| `FRONTEND_URL` | Yes | Frontend URL for CORS |
| `BETTER_AUTH_SECRET` | Yes | Better Auth secret key |
| `BETTER_AUTH_URL` | Yes | Backend URL for Better Auth |
| `STRIPE_SECRET_KEY` | No | Stripe secret key (test mode) |
| `STRIPE_WEBHOOK_SECRET` | No | Stripe webhook secret |
| `STRIPE_CURRENCY` | No | Currency code (default: bdt) |
| `GEMINI_API_KEY` | No | Google Gemini API key |
| `IMAGEBB_API_KEY` | No | ImageBB API key for avatars |

## Scripts

```bash
npm run dev         # Development server with hot reload
npm run build       # Compile TypeScript to dist/
npm run start       # Run production build
npm run type-check  # Type check without emitting
```

## API Endpoints

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register new user |
| POST | `/api/auth/login` | Public | Login |
| POST | `/api/auth/logout` | Auth | Logout |
| GET | `/api/auth/me` | Auth | Current user |
| PATCH | `/api/users/me` | Auth | Update profile |
| GET | `/api/users` | Admin | List all users |
| PATCH | `/api/users/:id/status` | Admin | Block/unblock user |
| PATCH | `/api/users/:id/role` | Admin | Change user role |
| GET | `/api/donors/search` | Public | Search donors |
| POST | `/api/donation-requests` | Auth+Active | Create request |
| GET | `/api/donation-requests/mine` | Auth | My requests |
| GET | `/api/donation-requests/public` | Public | Pending requests |
| GET | `/api/donation-requests/all` | Admin/Vol | All requests |
| GET | `/api/donation-requests/:id` | Auth | Request details |
| PATCH | `/api/donation-requests/:id` | Owner | Edit request |
| DELETE | `/api/donation-requests/:id` | Owner/Admin | Delete request |
| PATCH | `/api/donation-requests/:id/status` | Auth+Active | Update status |
| PATCH | `/api/donation-requests/:id/donate` | Auth+Active | Volunteer to donate |
| POST | `/api/payments/checkout` | Auth+Active | Create Stripe checkout |
| POST | `/api/payments/webhook` | Stripe | Payment webhook |
| GET | `/api/payments` | Auth | Funding history |
| GET | `/api/payments/total` | Public | Total funding |
| GET | `/api/dashboard/stats` | Admin/Vol | Dashboard statistics |
| POST | `/api/chatbot` | Public | AI chatbot |
| POST | `/api/contacts` | Public | Contact form |
| GET | `/api/health` | Public | Health check |

## Admin Setup

Create an admin user by editing the database directly:

```javascript
db.user.updateOne(
  { email: "admin@example.com" },
  { $set: { role: "admin" } }
)
```
