import { Router } from 'express';
import { createAdminController } from '../controllers/adminController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireAdmin } from '../middleware/roleMiddleware.js';
import { uploadBrandingLogo } from '../config/multer.js';

export function createAdminRouter(models, sequelize) {
  const router = Router();
  const controller = createAdminController(models, sequelize);
  const uploadBranding = uploadBrandingLogo.single('logo');

  router.use(requireAuth(models), requireAdmin());
  router.get('/dashboard', controller.dashboard);
  router.get('/doctors', controller.doctors);
  router.get('/doctors/:doctorProfileId/certificates/:certificateId/file', controller.doctorCertificateFile);
  router.patch('/doctors/:id/review', controller.reviewDoctor);
  router.get('/users', controller.users);
  router.patch('/users/:id/status', controller.updateUserStatus);
  router.get('/appointments', controller.appointments);
  router.patch('/appointments/:id/status', controller.updateAppointmentStatus);
  router.get('/settings', controller.settings);
  router.put('/settings/commission', controller.updateCommissionRate);
  router.put('/settings/branding', (req, res, next) => {
    uploadBranding(req, res, (error) => {
      if (error) {
        const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        return res.status(status).json({ success: false, message: error.message });
      }
      next();
    });
  }, controller.updateBranding);
  return router;
}

export default createAdminRouter;
