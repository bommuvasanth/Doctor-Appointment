# Doctor Appointment System

A doctor appointment application with separate React and Express apps. The backend supports PostgreSQL persistence through Sequelize migrations and environment-based configuration from a single root `.env` file. In-memory mock data remains available for isolated tests and development.

## Requirements

- Node.js 20.19+ (or 22.12+) and npm
- PostgreSQL for persistent API workflows

## Project structure

```text
doctor-appointment-system/
├── backend/
│   ├── config/
│   │   ├── database.js
│   │   ├── env.js
│   │   ├── multer.js
│   │   └── sequelize.js
│   ├── controllers/
│   ├── middleware/
│   ├── mocks/
│   ├── models/
│   │   └── index.js
│   ├── routes/
│   ├── scripts/
│   ├── seeders/
│   ├── services/
│   ├── tests/
│   ├── uploads/
│   ├── utils/
│   ├── validators/
│   ├── .gitignore
│   ├── app.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   ├── doctor/
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   ├── auth/
│   │   │   ├── doctor/
│   │   │   └── patient/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .env.example
├── .gitignore
└── README.md
```

## Install and run

### 1. Configure environment variables (root)

From the `doctor-appointment-system` root directory:

```powershell
Copy-Item .env.example .env
```

Set `DATABASE_URL` (or `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`), a private `JWT_SECRET`, and `VITE_API_BASE_URL` in the root `.env`. Keep `USE_MOCK_DATA=false` to use PostgreSQL.

- **Backend** loads the root `.env` via `backend/config/env.js`.
- **Frontend** loads `VITE_*` variables from the root `.env` via `envDir: '..'` in `frontend/vite.config.js`.

### 2. Backend

Open a terminal in `doctor-appointment-system/backend`:

```powershell
cd backend
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

The server authenticates to PostgreSQL before listening and starts the in-app reminder worker after connecting. The API listens on `http://localhost:5000` by default. Verify it with:

```powershell
Invoke-RestMethod http://localhost:5000/api/health
```

Expected response:

```json
{
  "status": "ok"
}
```

### 3. Frontend

Open a second terminal in `doctor-appointment-system/frontend`:

```powershell
cd frontend
npm install
npm start
```

Vite prints the local URL when the development server starts (normally `http://localhost:5173`).

## Build the frontend

```powershell
cd frontend
npm run build
```

## Environment variables

- `.env.example` (project root): single source of truth for both backend (port, CORS origin, PostgreSQL connection, JWT config, `USE_MOCK_DATA`) and frontend (`VITE_API_BASE_URL`).
- Keep `USE_MOCK_DATA=true` to run without PostgreSQL. Do not commit `.env` files or real secrets.

## Database migrations and seeders

The backend provides `npm run db:migrate`, `npm run db:rollback`, and `npm run db:seed`. Migrations and seeders are recorded in `SequelizeMeta` and `SequelizeData`; each operation runs in a PostgreSQL transaction. Run migrations before starting the API in database mode. Seed files create base application settings; provision an admin account separately.

Set `RUN_POSTGRES_TESTS=true` with `USE_MOCK_DATA=false` to enable the PostgreSQL API integration test. It creates temporary users and appointments and removes them after the test. The regular `npm test` suite runs without PostgreSQL.

## Patient module

The patient portal supports registration and login, profile editing, browsing approved doctors and their consultation fees, viewing available slots, booking, cancellation, rescheduling, appointment history, prescriptions, and read/unread notifications. The total fee is the consultation fee plus the percentage-based admin commission. Each appointment retains consultation-fee and commission-rate snapshots.

### Cancellation and rescheduling rules
- **Upcoming appointments:** Cancellation and rescheduling are allowed only after 24 hours from booking and at least 24 hours before the appointment start time. Rescheduling suggests the next available slot and moves the booking only after patient confirmation.
- **Missed / unavailable slots (On Confirmation):** If a `pending` or `confirmed` appointment's `endTime` has already passed, the 24-hour booking warning is hidden and the patient sees a **"Move to next available slot"** action. Clicking it finds the doctor's next available future slot and moves the appointment **only after confirmation** (it does not move silently on its own), syncing reminders and notifying both patient and doctor.
- **Completed / cancelled appointments** cannot be changed.

Booking requests, confirmations, completions, and schedule reminders are stored as notifications for appointment participants. Confirmed appointments receive reminders one day, one hour, and fifteen minutes before start time; cancelled or rescheduled appointments have their undelivered reminder records updated.

In normal database mode (`USE_MOCK_DATA=false`), patients and doctors create their own accounts through registration and sign in with those credentials. Doctor registration accepts an optional JPEG, PNG, or WebP profile photo up to 2 MB and an optional PDF, JPEG, or PNG professional certificate up to 5 MB. Doctors can also add certificates after registration. In-memory mock accounts are test fixtures only; they are not PostgreSQL users and reset when the backend restarts.

## Admin module

The admin portal provides dashboard statistics, doctor application review (including required rejection reasons), patient/doctor account activation, appointment status management, commission configuration, and public branding/logo settings. Admin APIs are under `/api/admin` and require an authenticated admin role. Public admin registration is not available. The public `/api/branding` endpoint supplies the configured name and logo; branding and doctor profile images are public, while certificate documents require authenticated doctor-owner or admin download routes.

In normal database mode (`USE_MOCK_DATA=false`), admins must be provisioned directly in PostgreSQL; public admin registration is unavailable. Mock-mode admin accounts are test fixtures only and must not be used in production. Commission changes affect future bookings; existing appointment fee and commission snapshots are retained.

## Database schema

The backend contains Sequelize models for `User`, `DoctorProfile`, `DoctorCertificate`, `AvailabilitySlot`, `Appointment`, `AppointmentReminder`, `Prescription`, `Notification`, and `AppSetting`. Models are defined in separate files and wired once by `initializeModels(sequelize)` in `backend/models/index.js`.

`backend/config/database.js` reads `DATABASE_URL` or PostgreSQL connection environment variables and validates required settings. In database mode, the API authenticates before listening.

The reminder scheduler runs in the API process and claims due records transactionally. A unique notification dedupe key and row locking prevent duplicate delivery across concurrent worker instances. Reminders are generated only for confirmed appointments and become cancelled when appointments are cancelled or moved.

## Installed stack

- **Frontend:** React, Vite, React Router DOM, Tailwind CSS (Vite plugin), Axios, Lucide React
- **Backend:** Node.js, Express, dotenv, Sequelize, PostgreSQL (`pg`, `pg-hstore`), bcryptjs, jsonwebtoken

The API selects either in-memory mock services (`USE_MOCK_DATA=true`) or Sequelize services. Do not commit `.env` files, passwords, database URLs, or production records.
#   D o c t o r - A p p o i n t m e n t  
 