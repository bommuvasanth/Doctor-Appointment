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

// Validate security configuration at startup
validateSecurityConfig();

const app = express();
const appDirectory = path.dirname(fileURLToPath(import.meta.url));

// Middleware
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  }),
);
app.use(express.json());

// Check if we should use mock data
const useMockData = process.env.USE_MOCK_DATA === 'true';

let sequelize = null;
let models = null;

if (useMockData) {
  console.log('🎭 Running in MOCK MODE - Using in-memory data instead of database');
  // Create mock models object for compatibility
  models = {
    User: null,
    DoctorProfile: null,
    PatientProfile: null,
    Certificate: null,
    AvailabilitySlot: null,
    Appointment: null,
    Prescription: null,
  };
} else {
  console.log('🗄️  Running in DATABASE MODE');
  // Initialize Sequelize and models
  const initialized = initializeSequelize();
  sequelize = initialized.sequelize;
  models = initialized.models;
}

// Routes
app.use('/api/health', healthRouter);
app.use('/api/chat', chatRouter);
app.use('/api/auth', createAuthRouter(models, sequelize));
app.use('/api/doctor', createDoctorRouter(models, sequelize));
app.use('/api/doctors', createPublicDoctorRouter(models));
app.use('/api/patient', createPatientRouter(models, sequelize));
app.use('/api/admin', createAdminRouter(models, sequelize));
app.get('/api/branding', createPublicBrandingController(models));

app.use('/api', (req, res) => {
  return res.status(404).json({ success: false, message: 'API endpoint not found' });
});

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
app.locals.useMockData = useMockData;

export default app;
