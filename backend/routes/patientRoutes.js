import { Router } from 'express';
import { createPatientController, createPublicDoctorController } from '../controllers/patientController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requirePatient } from '../middleware/roleMiddleware.js';

export function createPublicDoctorRouter(models) {
  const router = Router();
  const controller = createPublicDoctorController(models);
  router.get('/', controller.list);
  router.get('/:id/availability', controller.availability);
  router.get('/:id', controller.details);
  return router;
}

export function createPatientRouter(models, sequelize) {
  const router = Router();
  const controller = createPatientController(models, sequelize);
  router.use(requireAuth(models), requirePatient());
  router.get('/profile', controller.getProfile);
  router.put('/profile', controller.updateProfile);
  router.get('/appointments', controller.getAppointments);
  router.post('/appointments', controller.bookAppointment);
  router.get('/appointments/:id/reschedule-suggestion', controller.getRescheduleSuggestion);
  router.post('/appointments/:id/reschedule', controller.rescheduleAppointment);
  router.post('/appointments/:id/cancel', controller.cancelAppointment);
  router.get('/prescriptions', controller.getPrescriptions);
  router.get('/notifications', controller.getNotifications);
  router.patch('/notifications/read-all', controller.markAllNotificationsRead);
  router.patch('/notifications/:id/read', controller.markNotificationRead);
  return router;
}
