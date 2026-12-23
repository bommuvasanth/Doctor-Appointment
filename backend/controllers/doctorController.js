/**
 * Doctor Controller
 */

import {
  validateProfileUpdate,
  validateCertificateUpload,
  validateAvailabilitySlot,
  validatePrescription,
  validateAppointmentStatus,
} from '../validators/doctorValidators.js';

import {
  getDoctorProfile,
  updateDoctorProfile,
  uploadCertificate,
  getDoctorCertificates,
  getDoctorCertificateDocument,
  deleteCertificate,
  createAvailabilitySlot,
  getDoctorSlots,
  updateAvailabilitySlot,
  deleteAvailabilitySlot,
  getDoctorDashboard,
  getDoctorAppointments,
  updateDoctorAppointmentStatus,
  createPrescription,
  getPrescription,
} from '../services/doctorService.js';

import {
  deleteFile,
  fileExists,
  getCertificateFilePath,
  getFilePath,
} from '../config/multer.js';

// ─── Dashboard ───────────────────────────────────────────────────────────────

export function createGetDashboardController(models) {
  return async (req, res) => {
    try {
      const data = await getDoctorDashboard(models, req.user.id);
      return res.status(200).json({ success: true, message: 'Dashboard data retrieved successfully', data });
    } catch (error) {
      console.error('Get dashboard error:', error.message);
      return res.status(500).json({ success: false, message: 'Failed to retrieve dashboard data' });
    }
  };
}

// ─── Profile ─────────────────────────────────────────────────────────────────

export function createGetProfileController(models) {
  return async (req, res) => {
    try {
      const data = await getDoctorProfile(models, req.user.id);
      return res.status(200).json({ success: true, message: 'Profile retrieved successfully', data });
    } catch (error) {
      console.error('Get profile error:', error.message);
      return res.status(500).json({ success: false, message: 'Failed to retrieve profile' });
    }
  };
}

export function createUpdateProfileController(models) {
  return async (req, res) => {
    try {
      const validation = validateProfileUpdate(req.body);
      if (!validation.isValid) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
      }
      const data = await updateDoctorProfile(models, req.user.id, req.body);
      return res.status(200).json({ success: true, message: 'Profile updated successfully', data });
    } catch (error) {
      console.error('Update profile error:', error.message);
      return res.status(500).json({ success: false, message: 'Failed to update profile' });
    }
  };
}

// ─── Certificates ─────────────────────────────────────────────────────────────

export function createUploadCertificateController(models) {
  return async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'Certificate file is required' });
      }
      const validation = validateCertificateUpload(req.body);
      if (!validation.isValid) {
        deleteFile(req.file.path);
        return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
      }
      const data = await uploadCertificate(models, req.user.id, req.file, req.body);
      return res.status(201).json({ success: true, message: 'Certificate uploaded successfully', data });
    } catch (error) {
      console.error('Upload certificate error:', error.message);
      if (req.file) deleteFile(req.file.path);
      return res.status(500).json({ success: false, message: 'Failed to upload certificate' });
    }
  };
}

export function createGetCertificatesController(models) {
  return async (req, res) => {
    try {
      const data = await getDoctorCertificates(models, req.user.id);
      return res.status(200).json({ success: true, message: 'Certificates retrieved successfully', data });
    } catch (error) {
      console.error('Get certificates error:', error.message);
      return res.status(500).json({ success: false, message: 'Failed to retrieve certificates' });
    }
  };
}

export function createGetCertificateDocumentController(models) {
  return async (req, res) => {
    try {
      const result = await getDoctorCertificateDocument(models, req.user.id, req.params.id);
      const filePath = getCertificateFilePath(result.documentUrl);
      if (!fileExists(filePath)) {
        return res.status(404).json({ success: false, message: 'Certificate file not found' });
      }
      return res.sendFile(filePath, (error) => {
        if (error && !res.headersSent) {
          console.error('Download certificate error:', error.message);
          res.status(500).json({ success: false, message: 'Failed to retrieve certificate file' });
        }
      });
    } catch (error) {
      if (error.message === 'Certificate not found or access denied') {
        return res.status(404).json({ success: false, message: error.message });
      }
      console.error('Download certificate error:', error.message);
      return res.status(500).json({ success: false, message: 'Failed to retrieve certificate file' });
    }
  };
}

export function createDeleteCertificateController(models) {
  return async (req, res) => {
    try {
      const result = await deleteCertificate(models, req.user.id, req.params.id);
      const filePath = getFilePath(result.documentUrl);
      deleteFile(filePath);
      return res.status(200).json({ success: true, message: 'Certificate deleted successfully' });
    } catch (error) {
      console.error('Delete certificate error:', error.message);
      if (error.message === 'Certificate not found or access denied') {
        return res.status(404).json({ success: false, message: error.message });
      }
      return res.status(500).json({ success: false, message: 'Failed to delete certificate' });
    }
  };
}

// ─── Availability ─────────────────────────────────────────────────────────────

export function createAvailabilitySlotController(models) {
  return async (req, res) => {
    try {
      const validation = validateAvailabilitySlot(req.body);
      if (!validation.isValid) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
      }
      const data = await createAvailabilitySlot(models, req.user.id, req.body);
      return res.status(201).json({ success: true, message: 'Availability slot created successfully', data });
    } catch (error) {
      console.error('Create slot error:', error.message);
      if (error.message.includes('overlap') || error.name === 'SequelizeExclusionConstraintError') {
        return res.status(409).json({ success: false, message: 'This time slot overlaps with an existing availability slot' });
      }
      if (error.message.includes('approved')) {
        return res.status(403).json({ success: false, message: error.message });
      }
      return res.status(500).json({ success: false, message: 'Failed to create availability slot' });
    }
  };
}

export function createGetSlotsController(models) {
  return async (req, res) => {
    try {
      const filters = { status: req.query.status, fromDate: req.query.fromDate };
      const data = await getDoctorSlots(models, req.user.id, filters);
      return res.status(200).json({ success: true, message: 'Availability slots retrieved successfully', data });
    } catch (error) {
      console.error('Get slots error:', error.message);
      return res.status(500).json({ success: false, message: 'Failed to retrieve availability slots' });
    }
  };
}

export function createUpdateSlotController(models, sequelize) {
  return async (req, res) => {
    try {
      const validation = validateAvailabilitySlot(req.body);
      if (!validation.isValid) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
      }
      const data = await updateAvailabilitySlot(models, sequelize, req.user.id, req.params.id, req.body);
      return res.status(200).json({ success: true, message: 'Availability slot updated successfully', data });
    } catch (error) {
      console.error('Update slot error:', error.message);
      if (error.message === 'Cannot modify a booked slot') return res.status(409).json({ success: false, message: error.message });
      if (error.message.includes('overlap') || error.name === 'SequelizeExclusionConstraintError') {
        return res.status(409).json({ success: false, message: 'This time slot overlaps with an existing availability slot' });
      }
      if (error.message.includes('approved doctors')) return res.status(403).json({ success: false, message: error.message });
      if (error.message === 'Availability slot not found or access denied') return res.status(404).json({ success: false, message: error.message });
      return res.status(500).json({ success: false, message: 'Failed to update availability slot' });
    }
  };
}

export function createDeleteSlotController(models, sequelize) {
  return async (req, res) => {
    try {
      await deleteAvailabilitySlot(models, sequelize, req.user.id, req.params.id);
      return res.status(200).json({ success: true, message: 'Availability slot deleted successfully' });
    } catch (error) {
      console.error('Delete slot error:', error.message);
      if (error.message === 'Cannot delete a booked slot') return res.status(409).json({ success: false, message: error.message });
      if (error.message.includes('approved doctors')) return res.status(403).json({ success: false, message: error.message });
      if (error.message === 'Availability slot not found or access denied') return res.status(404).json({ success: false, message: error.message });
      return res.status(500).json({ success: false, message: 'Failed to delete availability slot' });
    }
  };
}

// ─── Appointments ─────────────────────────────────────────────────────────────

export function createGetAppointmentsController(models) {
  return async (req, res) => {
    try {
      const filters = { status: req.query.status, fromDate: req.query.fromDate };
      const data = await getDoctorAppointments(models, req.user.id, filters);
      return res.status(200).json({ success: true, message: 'Appointments retrieved successfully', data });
    } catch (error) {
      console.error('Get appointments error:', error.message);
      return res.status(500).json({ success: false, message: 'Failed to retrieve appointments' });
    }
  };
}

export function createUpdateAppointmentStatusController(models, sequelize) {
  return async (req, res) => {
    const validation = validateAppointmentStatus(req.body);
    if (!validation.isValid) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
    }
    try {
      const data = await updateDoctorAppointmentStatus(models, sequelize, req.user.id, req.params.appointmentId, req.body.status);
      return res.json({ success: true, data });
    } catch (error) {
      console.error('Update appointment status error:', error.message);
      if (error.message === 'Appointment not found or access denied') return res.status(404).json({ success: false, message: error.message });
      if (error.message === 'Invalid appointment status transition') return res.status(409).json({ success: false, message: error.message });
      if (error.message.includes('approved doctors')) return res.status(403).json({ success: false, message: error.message });
      return res.status(500).json({ success: false, message: 'Failed to update appointment status' });
    }
  };
}

// ─── Prescriptions ────────────────────────────────────────────────────────────

export function createPrescriptionController(models) {
  return async (req, res) => {
    try {
      const validation = validatePrescription(req.body);
      if (!validation.isValid) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
      }
      const data = await createPrescription(models, req.user.id, req.params.appointmentId, req.body);
      return res.status(201).json({ success: true, message: 'Prescription created successfully', data });
    } catch (error) {
      console.error('Create prescription error:', error.message);
      if (error.message === 'Prescription already exists for this appointment') return res.status(409).json({ success: false, message: error.message });
      if (error.message.includes('Prescription can only be created')) return res.status(409).json({ success: false, message: error.message });
      if (error.message === 'Appointment not found or access denied') return res.status(404).json({ success: false, message: error.message });
      return res.status(500).json({ success: false, message: 'Failed to create prescription' });
    }
  };
}

export function createGetPrescriptionController(models) {
  return async (req, res) => {
    try {
      const data = await getPrescription(models, req.user.id, req.params.appointmentId);
      return res.status(200).json({ success: true, message: 'Prescription retrieved successfully', data });
    } catch (error) {
      console.error('Get prescription error:', error.message);
      if (error.message === 'Prescription not found') return res.status(404).json({ success: false, message: error.message });
      if (error.message === 'Appointment not found or access denied') return res.status(404).json({ success: false, message: error.message });
      return res.status(500).json({ success: false, message: 'Failed to retrieve prescription' });
    }
  };
}

// ─── Single Appointment ───────────────────────────────────────────────────────

export function createGetAppointmentByIdController(models) {
  return async (req, res) => {
    try {
      const all = await getDoctorAppointments(models, req.user.id, {});
      const apt = all.find((a) => String(a.id) === String(req.params.id));
      if (!apt) return res.status(404).json({ success: false, message: 'Appointment not found or access denied' });
      return res.status(200).json({ success: true, message: 'Appointment retrieved successfully', data: apt });
    } catch (error) {
      console.error('Get appointment error:', error.message);
      if (error.message === 'Appointment not found or access denied') {
        return res.status(404).json({ success: false, message: error.message });
      }
      return res.status(500).json({ success: false, message: 'Failed to retrieve appointment' });
    }
  };
}
