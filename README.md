# EventPass — Full-Stack Event Ticket Booking System

## 1. Project Overview

**EventPass** is a full-stack Event Ticket Booking System built for the Incubyte technical assessment using **Test-Driven Development (Red-Green-Refactor)**, Clean Architecture, and SOLID principles. It enables users to discover upcoming events with multi-criteria filtering, book multiple tickets safely under concurrent load using PostgreSQL row-level locking, view and cancel eligible bookings, and allows administrators to manage events, add additional seat capacity, and monitor platform metrics.

---

## 2. Features

- **Authentication & RBAC**: User registration (`USER` role enforced on signup), login with JWT Bearer tokens, `bcryptjs` password hashing, and role-based route protection (`USER` and `ADMIN`).
- **Upcoming Event Discovery & Multi-Criteria Search**: Displays upcoming events by default sorted chronologically, with filters for free-text `search`, `name`, `venue`, `category`, date range (`startDate`–`endDate`), and price range (`minPrice`–`maxPrice`).
- **Concurrency-Safe Ticket Booking**: Books multiple tickets inside ACID PostgreSQL transactions using `SELECT ... FOR UPDATE` row locks to prevent overbooking and negative seat counts, computing exact `Decimal(10, 2)` totals.
- **Personal Bookings & Cancellation**: Authenticated users view only their own bookings (`GET /api/bookings/my`) and can cancel `CONFIRMED` bookings before an event starts, atomically restoring seats.
- **Admin Event & Seat Management**: Admins can create events (with unique `eventCode` enforcement), edit events (preserving seat accounting), delete events with no bookings, add additional seats (`PATCH /api/events/:id/seats`), and view dashboard metrics.
- **Responsive React SPA**: Clean, mobile-friendly Tailwind CSS interface covering all 10 user and admin workflows with toast notifications, loading states, and form validation.

---

## 3. Technology Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, React Router, Axios, Lucide React, Vite
- **Backend**: Node.js, Express.js, TypeScript, PostgreSQL, Prisma ORM, JWT (`jsonwebtoken`), `bcryptjs`, Zod, Helmet, CORS
- **Testing**: Vitest, Supertest, React Testing Library, `@testing-library/jest-dom`, `@testing-library/user-event`, V8 Coverage

---

## 4. System Architecture

```text
┌─────────────────────────────────────────────┐
│ React + TypeScript + Tailwind CSS (Vite)    │
│ AuthContext • ToastContext • ProtectedRoutes│
│ Axios Client (Bearer JWT Interceptor)       │
└──────────────────────┬──────────────────────┘
                       │ HTTP / JSON (/api/*)
┌──────────────────────▼──────────────────────┐
│ Express.js + TypeScript API                 │
│ Middlewares: Helmet, CORS, Auth, RBAC, Zod  │
│ Controllers -> Services -> Prisma ORM       │
│ Centralized AppError / Prisma / Zod Handler │
└──────────────────────┬──────────────────────┘
                       │ ACID Transactions + FOR UPDATE
┌──────────────────────▼──────────────────────┐
│ PostgreSQL Database (Prisma Migrations)     │
│ User • Event • Booking + CHECK Constraints  │
└─────────────────────────────────────────────┘
```

- **Dependency Inversion**: `createApp({ prisma })` injects `PrismaClient`, allowing production execution against PostgreSQL and deterministic Supertest + unit testing via `backend/tests/helpers/inMemoryDb.ts`.

---

## 5. Database Schema

Defined in [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma) and [`backend/prisma/migrations/20261211000000_init/migration.sql`](backend/prisma/migrations/20261211000000_init/migration.sql):

- **`User`**: `id` (UUID), `name`, `email` (unique), `password` (bcrypt hash), `role` (`USER` | `ADMIN`), `createdAt`, `updatedAt`.
- **`Event`**: `id` (UUID), `eventCode` (unique), `name`, `venue`, `category`, `description`, `eventDate`, `ticketPrice` (`Decimal(10,2)`), `totalSeats`, `availableSeats`, `createdAt`, `updatedAt`.
- **`Booking`**: `id` (UUID), `userId` (FK -> `User`), `eventId` (FK -> `Event`), `tickets`, `totalPrice` (`Decimal(10,2)`), `status` (`CONFIRMED` | `CANCELLED`), `bookedAt`, `cancelledAt`.

### Relationships & Integrity
- **User 1 → N Booking** & **Event 1 → N Booking** with `ON DELETE RESTRICT` so historical booking records and seat audit trails cannot be orphaned.
- **PostgreSQL `CHECK` Constraints**: `totalSeats > 0`, `availableSeats >= 0`, `availableSeats <= totalSeats`, `ticketPrice >= 0`, `tickets > 0`, `totalPrice >= 0`.

---

## 6. API Documentation

Full endpoint specifications, payloads, and error codes are documented in [`docs/api-documentation.md`](docs/api-documentation.md).

| Area | Method & Endpoint | Access | Description |
|---|---|---|---|
| Auth | `POST /api/auth/register` | Public | Register `USER`, return JWT |
| Auth | `POST /api/auth/login` | Public | Authenticate user, return JWT |
| Users | `GET /api/users/me` | Auth | Get current user profile |
| Users | `PATCH /api/users/me` | Auth | Update current user name |
| Events | `GET /api/events` | Public | List upcoming events + filters |
| Events | `GET /api/events/:id` | Public | Get event details |
| Events | `POST /api/events` | `ADMIN` | Create event (unique `eventCode`) |
| Events | `PUT /api/events/:id` | `ADMIN` | Update event details |
| Events | `DELETE /api/events/:id` | `ADMIN` | Delete event (if no bookings) |
| Seats | `PATCH /api/events/:id/seats` | `ADMIN` | Add additional event seats |
| Bookings | `POST /api/events/:id/book` | Auth | Book tickets transactionally |
| Bookings | `GET /api/bookings/my` | Auth | View own bookings |
| Bookings | `GET /api/bookings/:id` | Owner | View booking by ID |
| Bookings | `POST /api/bookings/:id/cancel` | Owner | Cancel pre-start booking |
| Admin | `GET /api/admin/dashboard` | `ADMIN` | Platform stats & recent bookings |

---

## 7. Installation Instructions

```bash
git clone <repository-url>
cd Incubyte-event-booking-system

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

---

## 8. Environment Variables

Copy the example files and provide your local values (never commit `.env`):

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

- **Backend (`backend/.env`)**:
  - `DATABASE_URL` — PostgreSQL connection string (e.g. `postgresql://postgres:your_password@localhost:5432/event_booking?schema=public`)
  - `TEST_DATABASE_URL` — PostgreSQL connection string for live DB integration tests
  - `NODE_ENV` — `development` | `test` | `production`
  - `PORT` — API port (default `5000`)
  - `CORS_ORIGIN` — Frontend origin (default `http://localhost:5173`)
  - `JWT_SECRET` — Strong secret string for signing JWTs
  - `JWT_EXPIRES_IN` — Token expiry (default `1d`)
  - `BCRYPT_SALT_ROUNDS` — Cost factor (default `10`)
- **Frontend (`frontend/.env`)**:
  - `VITE_API_BASE_URL` — Backend API URL (default `http://localhost:5000/api`)

---

## 9. Database Setup

### Option A: Local PostgreSQL
1. Ensure PostgreSQL is running and create the database (e.g. `event_booking`).
2. Configure `DATABASE_URL` in `backend/.env`.
3. Run Prisma migrations and generate the client:

```bash
cd backend
npx prisma generate
npx prisma migrate deploy
```

### Option B: Docker Compose
```bash
# From project root (uses POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB from .env or defaults)
docker compose up -d
cd backend
npx prisma generate
npx prisma migrate deploy
```

> **Admin User Setup**: Public registration (`POST /api/auth/register`) always creates a `USER` account for security. To promote a user to `ADMIN` locally, update their `role` via `npx prisma studio` or SQL (`UPDATE "User" SET role = 'ADMIN' WHERE email = 'admin@example.com';`).

---

## 10. Backend Execution

```bash
cd backend
npm run dev      # Development server with hot reload (http://localhost:5000)
npm run build    # Compile TypeScript to dist/
npm start        # Run compiled production build
```

---

## 11. Frontend Execution

```bash
cd frontend
npm run dev      # Start Vite dev server (http://localhost:5173)
npm run build    # Type-check and build production bundle in dist/
npm run preview  # Preview built bundle locally
```

### Production Full-Stack Docker Deployment
To build and run the entire stack (PostgreSQL + Express API + Nginx SPA reverse proxy) in production containers:
```bash
docker compose -f docker-compose.prod.yml up -d --build
```
The frontend and proxied API (`/api/*`) will be served together at `http://localhost:8088` (configurable via `FRONTEND_PORT` in `.env`).

### Free Cloud Deployment (Render Blueprint)
This repository includes [`render.yaml`](render.yaml) to deploy all three components on Render's free tier:
1. Push this repository to GitHub.
2. In the [Render Dashboard](https://dashboard.render.com), click **New → Blueprint** and connect your GitHub repository.
3. Render automatically provisions:
   - **`eventpass-db`** (Free PostgreSQL)
   - **`eventpass-backend`** (Free Node.js Web Service running `npx prisma migrate deploy && npm start`, with auto-generated `JWT_SECRET` and wired `DATABASE_URL` / `CORS_ORIGIN`)
   - **`eventpass-frontend`** (Free Static Site with SPA `/* -> /index.html` rewrite and wired `VITE_API_BASE_URL`)
4. Optionally enter `ADMIN_EMAIL` and `ADMIN_PASSWORD` when prompted by the Blueprint to auto-provision your initial `ADMIN` account on startup.

*(An optional [`frontend/vercel.json`](frontend/vercel.json) SPA rewrite config is also included if deploying the frontend separately on Vercel.)*

---

## 12. Testing Instructions

### Backend Tests
```bash
cd backend
npm run test:unit         # Run unit tests
npm run test:coverage     # Run tests with V8 coverage
npm run test:integration  # Run integration tests (requires configured PostgreSQL in .env for DB suites)
```

### Frontend Tests
```bash
cd frontend
npm test                  # Run React Testing Library tests
npm run test:coverage     # Run frontend tests with V8 coverage
```

---

## 13. Test Report

Full details are documented in [`docs/test-report.md`](docs/test-report.md).

- **Backend (Unit + Supertest API + Live PostgreSQL Integration Suites)**: **23 files passed, 79/79 tests passed, 0 failed** | Coverage (unit + API suites): **94.86%** statements/lines, **87.77%** branches, **100%** functions.
- **Frontend (Vitest + React Testing Library)**: **7 files passed, 16/16 tests passed, 0 failed** | Coverage: **84.51%** statements/lines (**89.55%** across `src/pages/*`).
- **Combined Executed**: **30 files passed, 95/95 tests passed, 0 failed**.

---

## 14. Screenshots

Screenshots of the live UI are not fabricated in this repository. Once your local PostgreSQL database and both servers are running (`backend` on `:5000` and `frontend` on `:5173`), capture screenshots of the rendered pages (Home/Filters, Event Details/Booking, My Bookings, Admin Dashboard, Manage Events) and place them under `docs/screenshots/`.

---

## 15. My AI Usage

- **AI Tools Used**: **Google Antigravity** (used throughout Phases 1–7 for architecture planning, TDD test-first authoring, backend/frontend TypeScript implementation, QA verification, and documentation).
- **How AI Helped**:
  - **Architecture & Database Design**: Structured the layered Express + Prisma + PostgreSQL architecture, check constraints, and row-level locking strategy (`SELECT ... FOR UPDATE`).
  - **TDD & Implementation**: Authored unit tests, Supertest HTTP integration tests, and React Testing Library tests prior to implementing each module, and caught edge cases such as timestamp-tie sorting in tests and controlled numeric input clearing in `EventDetailsPage.tsx`.
  - **Debugging & Verification**: Resolved Node v24 native `bcrypt` build issues by adopting `bcryptjs`, fixed TypeScript `typeRoots` and Vite `ImportMeta.env` typings, and generated coverage reports.
- **What I Personally Reviewed & Manage**:
  - Reviewed architectural decisions phase-by-phase, verified business rules against the assessment PDF, retained control over local PostgreSQL credentials in `.env` (never committing secrets), and maintained the `prompts/` conversation logs alongside conventional commits with `Co-authored-by:` trailers.
- **Reflection on AI-Assisted Development**:
  - Combining strict Red-Green-Refactor TDD with phase-by-phase human review kept AI-generated code modular, testable, and aligned with requirements—ensuring tests immediately surfaced real defects rather than relying on assumptions.
 
  - ADMIN Email-abhishekpandey06102002@gmail.com
  - password-Abhishek78@@
