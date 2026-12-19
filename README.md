# Doctor Appointment System

A full-stack **Doctor Appointment System** with three roles — **User (Patient)**, **Doctor**, and **Admin** — built with **React**, **Node.js/Express**, **Sequelize**, and **PostgreSQL**.

---

## Task Summary

- **Users (Patients)** can register, browse approved doctors, view consultation fees (including admin commission), book appointments from available slots, view prescriptions, and receive notifications.
- **Doctors** can register with certificates, obtain admin approval, manage their profile, set availability slots, view appointments, and issue prescriptions.
- **Admin** can approve or reject doctors, monitor users and appointments, and configure platform settings such as commission rate and branding.

---

## Key Features

- **Role-based authentication:** Secure JWT authentication (`bcryptjs` password hashing) with strict RBAC for `patient`, `doctor`, and `admin` roles.
- **Slot-based appointment booking (no double booking):** PostgreSQL constraints (`btree_gist` exclusion constraint and partial unique index) prevent overlapping doctor slots and double-booking of active appointments.
- **Fee calculation:** `Total Payable = Doctor Consultation Fee + Admin Commission`. Both values are stored as snapshots at booking time so future commission changes do not affect existing bookings.
- **Notifications & reminders:** In-app notifications for bookings, confirmations, completions, cancellations, and reschedules, plus automated reminders **1 day**, **1 hour**, and **15 minutes** before confirmed appointments.
- **Rescheduling (On Confirmation):** If a user is unavailable / misses a `pending` or `confirmed` slot after its end time passes, the system offers **Move to next available slot** and moves the appointment **only after confirmation**, syncing reminders and notifying both participants.
- **24-hour restriction:** Cancellation and rescheduling are blocked within **24 hours of booking** and when less than **24 hours remain** before the scheduled start time.

---

## Tech Stack

| Category | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router DOM 7, Tailwind CSS 4 (`@tailwindcss/vite`), Fetch API, Lucide React |
| **Backend** | Node.js (ESM), Express 5, `cors`, `dotenv`, `multer` (file uploads) |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, role-based access control (RBAC) |
| **Database & ORM** | PostgreSQL (`pg`, `pg-hstore`), Sequelize 6, transactional migrations & seeders, optional mock mode |
| **Testing & Tooling** | Node.js built-in test runner (`node --test`), `node --watch` |

---

## Project Structure

```text
doctor-appointment-system/
├── backend/
│   ├── config/          # Database, Sequelize, Multer, and root env loader (env.js)
│   ├── controllers/     # Request handlers (auth, patient, doctor, admin)
│   ├── middleware/      # JWT authentication and role authorization
│   ├── mocks/           # In-memory fixtures for mock mode / unit tests
│   ├── models/          # Sequelize models and associations
│   ├── routes/          # Express route definitions
│   ├── scripts/         # Database migration and seed runners
│   ├── seeders/         # Base application seeders
│   ├── services/        # Business logic (database & mock implementations)
│   ├── tests/           # Unit and integration tests
│   ├── uploads/         # Runtime uploaded files (gitignored except .gitkeep)
│   ├── utils/           # Timezone, fee calculation, and status helpers
│   ├── validators/      # Request validation helpers
│   ├── app.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/  # Shared UI and doctor components
│   │   ├── context/     # AuthContext provider
│   │   ├── hooks/       # Custom React hooks
│   │   ├── layouts/     # Portal layouts
│   │   ├── pages/       # Public, auth, patient, doctor, and admin pages
│   │   ├── services/    # Native Fetch API client (api.js) and domain services
│   │   ├── utils/       # Currency, download, and formatting helpers
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .env                 # Root environment config (gitignored, not committed)
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites
- **Node.js** 20.19+ (or 22.12+) and **npm**
- **PostgreSQL** (required when `USE_MOCK_DATA=false`)

### 1. Environment Variables
Create a single `.env` file in the **project root** with:

- **Backend:** `PORT`, `NODE_ENV`, `CORS_ORIGIN`, `USE_MOCK_DATA`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `DATABASE_URL` (or `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL`).
- **Frontend:** `VITE_API_BASE_URL=http://localhost:5000/api`.

> The backend loads the root `.env` via `backend/config/env.js`, and Vite reads `VITE_*` variables from the root directory via `envDir: '..'` in `frontend/vite.config.js`.

### 2. Backend Setup
```powershell
cd backend
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Health check:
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

Production build:
```powershell
cd frontend
npm run build
```

---

## Database & Migrations

- `npm run db:migrate` — Apply pending migrations transactionally (tracked in `SequelizeMeta`).
- `npm run db:rollback` — Roll back the last migration batch.
- `npm run db:seed` — Seed base application settings (tracked in `SequelizeData`).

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

## Security Notes

- Never commit `.env` files, database credentials, or real `JWT_SECRET` values.
- Certificate downloads are restricted to authenticated doctor owners and admins.
- Admin accounts must be provisioned directly in PostgreSQL in database mode (public admin registration is disabled).
