# HealthCare — Doctor Appointment System

A full-stack healthcare appointment management platform built with **React**, **Node.js/Express**, **Sequelize**, and **PostgreSQL**, supporting three role-based portals (**Patient**, **Doctor**, and **Admin**) along with an integrated **Gemini AI Assistant**.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Engineering Highlights](#engineering-highlights)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [API Overview](#api-overview)
- [Getting Started](#getting-started)
- [Database & Migrations](#database--migrations)
- [Testing](#testing)
- [Security & Privacy](#security--privacy)
- [Production Roadmap](#production-roadmap)

---

## Project Overview

- **Patients (Users)** can register, browse approved doctors, view transparent consultation fees (doctor fee + admin commission), book from available time slots, reschedule or cancel under policy rules, view prescriptions, and receive automated reminders.
- **Doctors** can register with profile photos and professional certificates, await admin approval, manage availability slots, review appointments, and issue digital prescriptions.
- **Admins** can approve or reject doctor applications (with required rejection reasons), manage users and appointments, configure platform commission rates, and customize branding/logo assets.
- **AI Assistant** answers platform questions (booking, fees, reminders, rescheduling rules) via the **Google Gemini API** with non-diagnostic medical guardrails.

---

## Key Features

- **Role-Based Authentication & Authorization** — JWT authentication with `bcryptjs` password hashing and strict RBAC for `patient`, `doctor`, and `admin` roles. Public admin registration is disabled.
- **Slot-Based Booking (No Double Booking)** — PostgreSQL `btree_gist` exclusion constraints and partial unique indexes enforce zero overlapping doctor slots and one active (`pending`/`confirmed`) booking per slot.
- **Dynamic Fee & Commission Calculation** — `Total Payable = Doctor Consultation Fee + Admin Commission`. Both values are persisted as immutable snapshots at booking time.
- **Automated Reminders & Notifications** — In-app notifications for bookings, confirmations, cancellations, reschedules, completions, and scheduled reminders (**1 day**, **1 hour**, and **15 minutes** before confirmed visits).
- **24-Hour Restriction** — Cancellation and rescheduling are restricted within **24 hours of booking** and when less than **24 hours remain** before the scheduled start time.
- **Auto-Move Rescheduling (On Confirmation)** — When a `pending` or `confirmed` appointment's `endTime` passes, the 24-hour notice is replaced by a **Move to next available slot** action. The appointment moves **only after user confirmation**, automatically syncing reminders and notifying both participants.
- **Secure File Uploads** — Doctor profile photos (JPEG/PNG/WebP, max 2 MB), professional certificates (PDF/JPEG/PNG, max 5 MB), and admin branding logos via `multer`.
- **Gemini AI Chatbot** — Floating chat widget connected to `POST /api/chat`, keeping `GEMINI_API_KEY` strictly on the server.

---

## Engineering Highlights

| Concern | Implementation |
| --- | --- |
| **Race Conditions** | Transactional `LOCK.UPDATE` row locks + PostgreSQL `btree_gist` exclusion constraint & partial unique index |
| **Financial Accuracy** | `consultationFeeSnapshot` & `adminCommissionRateSnapshot` stored per booking |
| **Idempotent Reminders** | Unique `dedupeKey` values prevent duplicate notifications across concurrent workers |
| **Timezone Safety** | Explicit IST wall-clock handling (`backend/utils/appointmentTime.js`) |
| **Centralized API Client** | Lightweight native **Fetch API** wrapper (`api.js`) with auth defaults, `FormData` handling, and blob downloads |
| **Secret Management** | Single root `.env` (gitignored) loaded by `backend/config/env.js` and Vite `envDir: '..'` |

---

## Tech Stack

| Category | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router DOM 7, Tailwind CSS 4 (`@tailwindcss/vite`), Fetch API, Lucide React |
| **Backend** | Node.js (ESM), Express 5, `cors`, `dotenv`, `multer` |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, role-based access control (RBAC) |
| **Database & ORM** | PostgreSQL (`pg`, `pg-hstore`), Sequelize 6, transactional migrations & seeders, optional mock mode |
| **AI Integration** | Google Gemini API (`gemini-2.5-flash` via server-side `fetch`) |
| **Testing & Tooling** | Node.js built-in test runner (`node --test`), `node --watch` |

---

## Project Structure

```text
doctor-appointment-system/
├── backend/
│   ├── config/          # Database, Sequelize, Multer, and root env loader (env.js)
│   ├── controllers/     # HTTP handlers (auth, patient, doctor, admin)
│   ├── middleware/      # JWT authentication and role authorization
│   ├── mocks/           # In-memory fixtures for mock mode and unit tests
│   ├── models/          # Sequelize models and associations
│   ├── routes/          # Express route definitions (incl. chatRoutes.js)
│   ├── scripts/         # Migration and seed runners
│   ├── seeders/         # Base application seeders
│   ├── services/        # Business logic (DB & mock implementations)
│   ├── tests/           # Unit and integration tests
│   ├── uploads/         # Runtime uploaded assets (gitignored except .gitkeep)
│   ├── utils/           # Timezone, fee calculation, and status helpers
│   ├── validators/      # Input validation helpers
│   ├── app.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/  # Shared UI (incl. ChatWidget.jsx) and doctor components
│   │   ├── context/     # AuthContext provider
│   │   ├── hooks/       # Custom React hooks
│   │   ├── layouts/     # Shared portal layouts
│   │   ├── pages/       # Public, auth, patient, doctor, and admin pages
│   │   ├── services/    # Native Fetch API client (api.js) and domain services
│   │   ├── utils/       # Currency, download, and formatting helpers
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## API Overview

| Prefix | Access | Purpose |
| --- | --- | --- |
| `/api/health` | Public | Server health check |
| `/api/branding` | Public | App name and logo configuration |
| `/api/doctors` | Public | Browse approved doctors and available slots |
| `/api/chat` | Public | Gemini AI chatbot proxy (`POST /api/chat`) |
| `/api/auth` | Public / Auth | Registration, login, and current user (`/me`) |
| `/api/patient` | `patient` | Bookings, reschedule suggestions, cancellation, prescriptions, notifications |
| `/api/doctor` | `doctor` | Profile, certificates, availability slots, appointments, prescriptions |
| `/api/admin` | `admin` | Dashboard stats, doctor approvals, users, appointments, commission & branding settings |

---

## Getting Started

### Prerequisites
- **Node.js** 20.19+ (or 22.12+) and **npm**
- **PostgreSQL** (required when `USE_MOCK_DATA=false`)

### 1. Environment Variables
Create a single `.env` file at the **project root**:

```env
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
USE_MOCK_DATA=false
JWT_SECRET=replace-with-a-strong-random-secret
JWT_EXPIRES_IN=1d
DATABASE_URL=
DB_HOST=localhost
DB_PORT=5432
DB_NAME=doctor_appointment
DB_USER=postgres
DB_PASSWORD=your-password
DB_SSL=false
DB_SSL_REJECT_UNAUTHORIZED=true
VITE_API_BASE_URL=http://localhost:5000/api
GEMINI_API_KEY=your-gemini-api-key
```

> Both the backend (`backend/config/env.js`) and frontend (`envDir: '..'` in `frontend/vite.config.js`) load this single root `.env`.

### 2. Backend Setup
```powershell
cd backend
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Verify the API:
```powershell
Invoke-RestMethod http://localhost:5000/api/health
```
Expected response: `{ "status": "ok" }`.

### 3. Frontend Setup
In a second terminal:
```powershell
cd frontend
npm install
npm start
```
The app runs at `http://localhost:5173` by default.

Build for production:
```powershell
cd frontend
npm run build
```

---

## Database & Migrations

- `npm run db:migrate` — Apply pending migrations inside a transaction (`SequelizeMeta`).
- `npm run db:rollback` — Roll back the last migration batch.
- `npm run db:seed` — Seed base application settings (`SequelizeData`).

Core models: `User`, `DoctorProfile`, `DoctorCertificate`, `AvailabilitySlot`, `Appointment`, `AppointmentReminder`, `Prescription`, `Notification`, and `AppSetting`.

---

## Testing

```powershell
cd backend
npm test
```

- Default tests run in mock mode without PostgreSQL.
- To run the PostgreSQL integration test, set `RUN_POSTGRES_TESTS=true` and `USE_MOCK_DATA=false`.

---

## Security & Privacy

- `.env` is excluded via `.gitignore` — never commit real database passwords, `JWT_SECRET`, or `GEMINI_API_KEY`.
- Doctor certificate files are served only through authenticated owner/admin routes.
- Public admin registration is disabled; provision admin users directly in PostgreSQL.
- The AI chatbot instructs users to consult a qualified doctor rather than attempting medical diagnosis.

---

## Production Roadmap

- External **Email / SMS / WhatsApp** delivery for appointment confirmations and reminders.
- **Rate limiting** on `/api/chat` and authentication routes.
- **Structured audit logs** for admin approvals, commission changes, and status overrides.
- **Server-side pagination & filtering** for appointments, notifications, and audit logs.
- **Payment & refund lifecycle** aligned with the 24-hour cancellation policy.
