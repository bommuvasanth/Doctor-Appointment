import cors from 'cors';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import healthRouter from './routes/health.routes.js';
import chatRouter from './routes/chatRoutes.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createDoctorRouter } from './routes/doctorRoutes.js';
import { createPatientRouter, createPublicDoctorRouter } from './routes/patientRoutes.js';
import { createAdminRouter } from './routes/adminRoutes.js';
import { createPublicBrandingController } from './controllers/adminController.js';
import { initializeSequelize } from './config/sequelize.js';
import { validateSecurityConfig } from './services/authService.js';

// ─── Startup Security Check ───────────────────────────────────────────────────
// Ensures required secrets (like JWT_SECRET) are set before the server starts.
validateSecurityConfig();

const app = express();
const appDirectory = path.dirname(fileURLToPath(import.meta.url));

// ─── Global Middleware ────────────────────────────────────────────────────────
// Allows requests from the frontend origin and parses incoming JSON bodies.
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  }),
);
app.use(express.json());

// ─── Database Initialization ──────────────────────────────────────────────────
// Connects Sequelize models to PostgreSQL.
const { sequelize, models } = initializeSequelize();

// ─── API Routes ───────────────────────────────────────────────────────────────
// Public routes: health check, doctors listing, branding, and Gemini AI chatbot.
// Protected routes: auth, patient, doctor, and admin (guarded by JWT + role checks).
app.use('/api/health', healthRouter);
app.use('/api/chat', chatRouter);
app.use('/api/auth', createAuthRouter(models, sequelize));
app.use('/api/doctor', createDoctorRouter(models, sequelize));
app.use('/api/doctors', createPublicDoctorRouter(models));
app.use('/api/patient', createPatientRouter(models, sequelize));
app.use('/api/admin', createAdminRouter(models, sequelize));
app.get('/api/branding', createPublicBrandingController(models));

// Fallback handler for unknown /api routes.
app.use('/api', (req, res) => {
  return res.status(404).json({ success: false, message: 'API endpoint not found' });
});

// Handles malformed JSON or oversized request payloads cleanly.
app.use((error, req, res, next) => {
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON request body' });
  }
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request body is too large' });
  }
  return next(error);
});

// Only non-sensitive user-facing uploads are public; certificates use authenticated API routes.
app.use('/uploads/branding', express.static(path.join(appDirectory, 'uploads', 'branding')));
app.use('/uploads/doctors', express.static(path.join(appDirectory, 'uploads', 'doctors')));

// Make models and sequelize available to other modules if needed
app.locals.models = models;
app.locals.sequelize = sequelize;

export default app;
