import { Router } from 'express';
import {
  createGetProfileController,
  createUpdateProfileController,
  createUploadCertificateController,
  createGetCertificatesController,
  createGetCertificateDocumentController,
  createDeleteCertificateController,
  createAvailabilitySlotController,
  createGetSlotsController,
  createUpdateSlotController,
  createDeleteSlotController,
  createGetDashboardController,
  createGetAppointmentsController,
  createUpdateAppointmentStatusController,
  createGetAppointmentByIdController,
  createPrescriptionController,
  createGetPrescriptionController,
} from '../controllers/doctorController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireDoctor } from '../middleware/roleMiddleware.js';
import { uploadCertificate } from '../config/multer.js';

export function createDoctorRouter(models, sequelize) {
  const router = Router();
  router.use(requireAuth(models), requireDoctor());
  router.get('/dashboard', createGetDashboardController(models));
  router.get('/profile', createGetProfileController(models));
  router.put('/profile', createUpdateProfileController(models));
  router.post('/certificates', (req, res, next) => {
    uploadCertificate.single('certificate')(req, res, (error) => {
      if (error) {
        const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        return res.status(status).json({ success: false, message: error.message });
      }
      next();
    });
  }, createUploadCertificateController(models));
  router.get('/certificates', createGetCertificatesController(models));
  router.get('/certificates/:id/file', createGetCertificateDocumentController(models));
  router.delete('/certificates/:id', createDeleteCertificateController(models));
  router.post('/availability', createAvailabilitySlotController(models));
  router.get('/availability', createGetSlotsController(models));
  router.put('/availability/:id', createUpdateSlotController(models, sequelize));
  router.delete('/availability/:id', createDeleteSlotController(models, sequelize));
  router.get('/appointments', createGetAppointmentsController(models));
  router.get('/appointments/:id', createGetAppointmentByIdController(models));
  router.patch('/appointments/:appointmentId/status', createUpdateAppointmentStatusController(models, sequelize));
  router.post('/appointments/:appointmentId/prescription', createPrescriptionController(models));
  router.get('/appointments/:appointmentId/prescription', createGetPrescriptionController(models));
  return router;
}

export default createDoctorRouter;
