// Load root .env variables before importing app config.
import './config/env.js';
import app from './app.js';
import { assertDatabaseReady } from './config/sequelize.js';
import { startAppointmentReminderScheduler } from './services/notificationService.js';

const port = Number(process.env.PORT) || 5000;
const { models, sequelize } = app.locals;

// ─── Startup: Connect DB & Start Reminder Scheduler ───────────────────────────
// Verifies PostgreSQL connection and schema readiness before accepting requests.
await sequelize.authenticate();
console.log('Database connection established successfully');
await assertDatabaseReady(sequelize);
const stopReminderScheduler = startAppointmentReminderScheduler(models, sequelize);

// ─── HTTP Server ──────────────────────────────────────────────────────────────
const server = app.listen(port, () => {
  console.log(`API server listening on port ${port}`);
});

// ─── Graceful Shutdown ────────────────────────────────────────────────────────
// Stops the reminder scheduler, closes HTTP server, and disconnects PostgreSQL cleanly.

async function shutdown(signal) {
  console.log(`Received ${signal}; shutting down`);
  stopReminderScheduler();
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
  if (sequelize) await sequelize.close();
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    shutdown(signal).catch((error) => {
      console.error('Failed to shut down cleanly:', error);
      process.exitCode = 1;
    });
  });
}
