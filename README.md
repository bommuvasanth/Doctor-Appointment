# HealthCare — Doctor Appointment System

A full-stack healthcare appointment management platform built with **React**, **Node.js/Express**, **Sequelize**, and **PostgreSQL**. It provides dedicated portals for **Patients**, **Doctors**, and **Administrators** with role-based access control, smart rescheduling rules, automated reminders, and fee/commission snapshot tracking.

---

## Table of Contents

- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [1. Environment Configuration](#1-environment-configuration)
  - [2. Backend Setup](#2-backend-setup)
  - [3. Frontend Setup](#3-frontend-setup)
- [Business Rules](#business-rules)
- [Database & Migrations](#database--migrations)
- [Testing](#testing)
- [Security Notes](#security-notes)

---

## Key Features

### Patient Portal
- Register, sign in, and manage profile details.
- Browse approved doctors by specialty, view consultation fees, and inspect available time slots.
- Book appointments with transparent fee breakdown (consultation fee + admin commission snapshot).
- Cancel or reschedule upcoming visits subject to the 24-hour booking/change policy.
- **Auto-move on confirmation for missed/unavailable slots:** When a `pending` or `confirmed` appointment's end time passes, patients can click **Move to next available slot** and confirm the suggested future time.
- View appointment history, prescriptions, and read/unread notifications.

### Doctor Portal
- Register with optional profile photo (JPEG/PNG/WebP, max 2 MB) and professional certificate (PDF/JPEG/PNG, max 5 MB).
- Manage availability slots, view appointment details, and issue prescriptions.
- Upload additional certificates after registration and track approval status (`pending`, `approved`, `rejected`).

### Admin Portal
- Dashboard analytics, doctor application review (with required rejection reasons), and account activation/deactivation.
- Appointment status management, commission rate configuration, and public branding/logo settings.
- Strict role-based authorization under `/api/admin` (public admin registration is disabled).

### Automated Reminders & Notifications
- In-process transactional reminder scheduler for confirmed appointments (**1 day**, **1 hour**, and **15 minutes** before start time).
- Dedupe keys and row locking prevent duplicate notifications across concurrent instances.
- Undelivered reminders are automatically updated or cancelled when appointments are rescheduled or cancelled.

---

## Tech Stack

| Category | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router DOM 7, Tailwind CSS 4 (`@tailwindcss/vite`), Fetch API, Lucide React |
| **Backend** | Node.js (ESM), Express 5, `cors`, `dotenv`, `multer` (file uploads) |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, role-based access control (RBAC) |
| **Database & ORM** | PostgreSQL (`pg`, `pg-hstore`), Sequelize 6, transactional migrations & seeders, optional in-memory mock mode |
| **Testing & Tooling** | Node.js built-in test runner (`node --test`), `node --watch` for dev reload |

---

## Project Structure

```text
doctor-appointment-system/
├── backend/
│   ├── config/          # Database, Sequelize, Multer, and root env loader (env.js)
│   ├── controllers/     # HTTP request handlers (auth, patient, doctor, admin)
│   ├── middleware/      # JWT auth and role-based access control
│   ├── mocks/           # In-memory fixture data for mock mode
│   ├── models/          # Sequelize models and associations
│   ├── routes/          # Express route definitions
│   ├── scripts/         # Database migration and seed runners
│   ├── seeders/         # Base application seeders
│   ├── services/        # Business logic (DB and mock implementations)
│   ├── tests/           # Unit and integration tests
│   ├── uploads/         # Runtime uploaded assets (gitignored except .gitkeep)
│   ├── utils/           # Timezone, fee breakdown, and status helpers
│   ├── validators/      # Input validation schemas
│   ├── app.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable UI and doctor-specific components
│   │   ├── context/     # AuthContext provider
│   │   ├── hooks/       # Custom React hooks
│   │   ├── layouts/     # Shared portal layouts
│   │   ├── pages/       # Public, auth, patient, doctor, and admin pages
│   │   ├── services/    # Fetch API clients
│   │   ├── utils/       # Currency, download, and formatting helpers
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .env.example         # Unified environment template (backend + frontend)
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites
- **Node.js** 20.19+ (or 22.12+) and **npm**
- **PostgreSQL** (required when `USE_MOCK_DATA=false`)

### 1. Environment Configuration

Create a single `.env` file at the **project root**:

```powershell
Copy-Item .env.example .env
```

Update the values in `.env`:
- **Backend:** `PORT`, `CORS_ORIGIN`, `USE_MOCK_DATA`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and either `DATABASE_URL` or `DB_HOST` / `DB_PORT` / `DB_NAME` / `DB_USER` / `DB_PASSWORD`.
- **Frontend:** `VITE_API_BASE_URL` (default: `http://localhost:5000/api`).

> The backend loads the root `.env` through `backend/config/env.js`, and the frontend reads `VITE_*` variables from the root directory via `envDir: '..'` in `frontend/vite.config.js`.

### 2. Backend Setup

```powershell
cd backend
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Verify the API is running:

```powershell
Invoke-RestMethod http://localhost:5000/api/health
```

Expected response:

```json
{
  "status": "ok"
}
```

### 3. Frontend Setup

In a second terminal:

```powershell
cd frontend
npm install
npm start
```

Vite serves the app at `http://localhost:5173` by default.

To build for production:

```powershell
cd frontend
npm run build
```

---

## Business Rules

- **Upcoming appointments:** Cancellation and rescheduling are allowed only after **24 hours from booking** and at least **24 hours before** the scheduled start time.
- **Missed / unavailable slots (On Confirmation):** After a `pending` or `confirmed` appointment's `endTime` passes, the 24-hour warning is replaced by a **Move to next available slot** action. The appointment moves **only after user confirmation**, syncing reminders and notifying both patient and doctor.
- **Completed / cancelled appointments:** Cannot be modified.
- **Fee snapshots:** Consultation fee and admin commission rate are captured at booking time; future commission changes do not alter existing bookings.

---

## Database & Migrations

Available backend scripts:

- `npm run db:migrate` — Apply pending migrations inside a transaction.
- `npm run db:rollback` — Roll back the last migration batch.
- `npm run db:seed` — Seed base application settings (`SequelizeData`).

PostgreSQL-specific constraints include UUID primary/foreign keys, `btree_gist` exclusion constraints to prevent overlapping non-cancelled doctor slots, and a partial unique index ensuring each slot has at most one active (`pending`/`confirmed`) booking.

Core models: `User`, `DoctorProfile`, `DoctorCertificate`, `AvailabilitySlot`, `Appointment`, `AppointmentReminder`, `Prescription`, `Notification`, and `AppSetting`.

---

## Testing

```powershell
cd backend
npm test
```

- The standard test suite runs in mock mode without PostgreSQL.
- To run the PostgreSQL integration test, set `RUN_POSTGRES_TESTS=true` and `USE_MOCK_DATA=false`.

---

## Security Notes

- Never commit `.env` files, database credentials, or JWT secrets.
- Always configure a strong, random `JWT_SECRET` (at least 32 characters) in production.
- Certificate downloads are restricted to authenticated doctor owners and admins.
- Admin accounts must be provisioned directly in PostgreSQL when running in database mode.
