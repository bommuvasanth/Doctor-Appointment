import * as adminService from '../services/adminService.js';
import * as adminServiceMock from '../services/adminServiceMock.js';
import {
  deleteFile,
  fileExists,
  getCertificateFilePath,
  getFilePath,
} from '../config/multer.js';
import {
  validateAdminAppointmentStatus,
  validateBranding,
  validateCommissionRate,
  validateDoctorReview,
  validateUserStatus,
} from '../validators/adminValidators.js';

const isMock = () => process.env.USE_MOCK_DATA === 'true';
const run = (models, mockName, databaseName, mockArgs = [], databaseArgs = mockArgs) => (
  isMock()
    ? adminServiceMock[mockName](...mockArgs)
    : adminService[databaseName](models, ...databaseArgs)
);

function respondError(res, error, fallback) {
  if (['Doctor application not found', 'User not found', 'Appointment not found'].includes(error.message)) {
    return res.status(404).json({ success: false, message: error.message });
  }
  if (error.message === 'Invalid appointment status') {
    return res.status(400).json({ success: false, message: error.message });
  }
  if (error.message === 'Invalid appointment status transition') {
    return res.status(409).json({ success: false, message: error.message });
  }
  console.error(fallback, error);
  return res.status(500).json({ success: false, message: fallback });
}

export function createAdminController(models, sequelize) {
  return {
    dashboard: async (req, res) => {
      try {
        const data = await run(models, 'getAdminDashboardMock', 'getAdminDashboard');
        return res.json({ success: true, data });
      } catch (error) {
        return respondError(res, error, 'Failed to load dashboard statistics');
      }
    },
    doctors: async (req, res) => {
      const status = req.query.status || 'pending';
      if (!['pending', 'approved', 'rejected', 'all'].includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid doctor application status' });
      }
      try {
        const data = await run(models, 'getDoctorApplicationsMock', 'getDoctorApplications', [status]);
        return res.json({ success: true, data });
      } catch (error) {
        return respondError(res, error, 'Failed to retrieve doctor applications');
      }
    },
    doctorCertificateFile: async (req, res) => {
      try {
        const result = await run(
          models,
          'getDoctorCertificateDocumentMock',
          'getDoctorCertificateDocument',
          [req.params.doctorProfileId, req.params.certificateId],
        );
        const filePath = getCertificateFilePath(result.documentUrl);
        if (!fileExists(filePath)) {
          return res.status(404).json({ success: false, message: 'Certificate file not found' });
        }
        return res.sendFile(filePath, (error) => {
          if (error && !res.headersSent) {
            console.error('Download doctor certificate error:', error.message);
            res.status(500).json({ success: false, message: 'Failed to retrieve certificate file' });
          }
        });
      } catch (error) {
        if (error.message === 'Certificate not found') {
          return res.status(404).json({ success: false, message: error.message });
        }
        console.error('Download doctor certificate error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to retrieve certificate file' });
      }
    },
    reviewDoctor: async (req, res) => {
      const validation = validateDoctorReview(req.body);
      if (!validation.isValid) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
      }
      try {
        const data = await run(
          models,
          'reviewDoctorApplicationMock',
          'reviewDoctorApplication',
          [req.params.id, req.body.status, req.body.rejectionReason || ''],
          [sequelize, req.params.id, req.body.status, req.body.rejectionReason || ''],
        );
        return res.json({ success: true, data });
      } catch (error) {
        return respondError(res, error, 'Failed to review doctor application');
      }
    },
    users: async (req, res) => {
      try {
        const data = await run(models, 'getManagedUsersMock', 'getManagedUsers');
        return res.json({ success: true, data });
      } catch (error) {
        return respondError(res, error, 'Failed to retrieve users');
      }
    },
    updateUserStatus: async (req, res) => {
      const validation = validateUserStatus(req.body);
      if (!validation.isValid) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
      }
      try {
        const data = await run(
          models,
          'updateManagedUserStatusMock',
          'updateManagedUserStatus',
          [req.params.id, req.body.isActive],
        );
        return res.json({ success: true, data });
      } catch (error) {
        return respondError(res, error, 'Failed to update user status');
      }
    },
    appointments: async (req, res) => {
      const status = req.query.status || 'all';
      if (!['all', 'pending', 'confirmed', 'completed', 'cancelled', 'rejected', 'no_show'].includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid appointment status' });
      }
      try {
        const data = await run(models, 'getManagedAppointmentsMock', 'getManagedAppointments', [status]);
        return res.json({ success: true, data });
      } catch (error) {
        return respondError(res, error, 'Failed to retrieve appointments');
      }
    },
    updateAppointmentStatus: async (req, res) => {
      const validation = validateAdminAppointmentStatus(req.body);
      if (!validation.isValid) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
      }
      try {
        const data = await run(
          models,
          'updateManagedAppointmentStatusMock',
          'updateManagedAppointmentStatus',
          [req.params.id, req.body.status],
          [sequelize, req.params.id, req.body.status],
        );
        return res.json({ success: true, data });
      } catch (error) {
        return respondError(res, error, 'Failed to update appointment');
      }
    },
    settings: async (req, res) => {
      try {
        const data = await run(models, 'getAdminSettingsMock', 'getAdminSettings');
        return res.json({ success: true, data });
      } catch (error) {
        return respondError(res, error, 'Failed to retrieve settings');
      }
    },
    updateCommissionRate: async (req, res) => {
      const validation = validateCommissionRate(req.body);
      if (!validation.isValid) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
      }
      try {
        const data = await run(
          models,
          'updateCommissionRateMock',
          'updateCommissionRate',
          [validation.rate],
        );
        return res.json({ success: true, data });
      } catch (error) {
        return respondError(res, error, 'Failed to update commission rate');
      }
    },
    updateBranding: async (req, res) => {
      const validation = validateBranding(req.body, Boolean(req.file));
      if (!validation.isValid) {
        if (req.file) deleteFile(req.file.path);
        return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
      }
      const logoUrl = req.file ? `/uploads/branding/${req.file.filename}` : null;
      try {
        const result = await run(
          models,
          'updateBrandingMock',
          'updateBranding',
          [req.body.brandName, logoUrl],
        );
        if (result.previousLogoUrl && result.previousLogoUrl !== result.branding.logoUrl &&
            result.previousLogoUrl.startsWith('/uploads/branding/')) {
          deleteFile(getFilePath(result.previousLogoUrl));
        }
        return res.json({ success: true, data: result.branding });
      } catch (error) {
        if (req.file) deleteFile(req.file.path);
        return respondError(res, error, 'Failed to update branding');
      }
    },
  };
}

export function createPublicBrandingController(models) {
  return async (req, res) => {
    try {
      const data = await run(models, 'getPublicBrandingMock', 'getPublicBranding');
      return res.json({ success: true, data });
    } catch (error) {
      return respondError(res, error, 'Failed to load branding');
    }
  };
}
