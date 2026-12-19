import * as patientService from '../services/patientService.js';
import * as patientServiceMock from '../services/patientServiceMock.js';
import {
  validateAppointmentBooking,
  validateAppointmentReschedule,
  validatePatientProfile,
} from '../validators/patientValidators.js';

const useMockData = () => process.env.USE_MOCK_DATA === 'true';
const run = (models, mockName, databaseName, mockArgs, databaseArgs = mockArgs) => (
  useMockData()
    ? patientServiceMock[mockName](...mockArgs)
    : patientService[databaseName](models, ...databaseArgs)
);

function handleError(res, error, fallbackMessage) {
  if (error.message === 'Patient not found' || error.message === 'Doctor not found' ||
      error.message === 'Appointment not found' || error.message === 'Notification not found') {
    return res.status(404).json({ success: false, message: error.message });
  }
  if (
    error.name === 'SequelizeUniqueConstraintError' ||
    error.message === 'Appointment slot is no longer available' ||
    error.message === 'Select a different available slot' ||
    error.message.startsWith('This appointment can no longer be') ||
    error.message.startsWith('Appointments can only be cancelled or rescheduled')
  ) {
    return res.status(409).json({ success: false, message: error.message });
  }
  console.error(fallbackMessage, error);
  return res.status(500).json({ success: false, message: fallbackMessage });
}

export function createPublicDoctorController(models) {
  return {
    list: async (req, res) => {
      try {
        const data = await run(models, 'listDoctorsMock', 'listDoctors', [req.query.search || '']);
        return res.json({ success: true, data });
      } catch (error) {
        return handleError(res, error, 'Failed to retrieve doctors');
      }
    },
    details: async (req, res) => {
      try {
        const data = await run(models, 'getDoctorDetailsMock', 'getDoctorDetails', [req.params.id]);
        return res.json({ success: true, data });
      } catch (error) {
        return handleError(res, error, 'Failed to retrieve doctor profile');
      }
    },
    availability: async (req, res) => {
      try {
        const data = await run(models, 'getAvailableSlotsMock', 'getAvailableSlots', [req.params.id, req.query.fromDate]);
        return res.json({ success: true, data });
      } catch (error) {
        return handleError(res, error, 'Failed to retrieve available appointments');
      }
    },
  };
}

export function createPatientController(models, sequelize) {
  return {
    getProfile: async (req, res) => {
      try {
        const data = await run(models, 'getPatientProfileMock', 'getPatientProfile', [req.user.id]);
        return res.json({ success: true, data });
      } catch (error) {
        return handleError(res, error, 'Failed to retrieve patient profile');
      }
    },
    updateProfile: async (req, res) => {
      const validation = validatePatientProfile(req.body);
      if (!validation.isValid) return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
      try {
        const data = await run(models, 'updatePatientProfileMock', 'updatePatientProfile', [req.user.id, req.body]);
        return res.json({ success: true, data });
      } catch (error) {
        return handleError(res, error, 'Failed to update patient profile');
      }
    },
    bookAppointment: async (req, res) => {
      const validation = validateAppointmentBooking(req.body);
      if (!validation.isValid) return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
      try {
        const data = await run(models, 'bookAppointmentMock', 'bookAppointment', [req.user.id, req.body], [sequelize, req.user.id, req.body]);
        return res.status(201).json({ success: true, data });
      } catch (error) {
        return handleError(res, error, 'Failed to book appointment');
      }
    },
    getRescheduleSuggestion: async (req, res) => {
      try {
        const data = await run(
          models,
          'getPatientRescheduleSuggestionMock',
          'getPatientRescheduleSuggestion',
          [req.user.id, req.params.id],
        );
        return res.json({ success: true, data });
      } catch (error) {
        return handleError(res, error, 'Failed to suggest an appointment time');
      }
    },
    rescheduleAppointment: async (req, res) => {
      const validation = validateAppointmentReschedule(req.body);
      if (!validation.isValid) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
      }
      try {
        const data = await run(
          models,
          'reschedulePatientAppointmentMock',
          'reschedulePatientAppointment',
          [req.user.id, req.params.id, req.body],
          [sequelize, req.user.id, req.params.id, req.body],
        );
        return res.json({ success: true, data });
      } catch (error) {
        return handleError(res, error, 'Failed to reschedule appointment');
      }
    },
    getAppointments: async (req, res) => {
      try {
        const data = await run(models, 'getPatientAppointmentsMock', 'getPatientAppointments', [req.user.id]);
        return res.json({ success: true, data });
      } catch (error) {
        return handleError(res, error, 'Failed to retrieve appointments');
      }
    },
    cancelAppointment: async (req, res) => {
      try {
        const data = await run(models, 'cancelPatientAppointmentMock', 'cancelPatientAppointment', [req.user.id, req.params.id], [sequelize, req.user.id, req.params.id]);
        return res.json({ success: true, data });
      } catch (error) {
        return handleError(res, error, 'Failed to cancel appointment');
      }
    },
    getPrescriptions: async (req, res) => {
      try {
        const data = await run(models, 'getPatientPrescriptionsMock', 'getPatientPrescriptions', [req.user.id]);
        return res.json({ success: true, data });
      } catch (error) {
        return handleError(res, error, 'Failed to retrieve prescriptions');
      }
    },
    getNotifications: async (req, res) => {
      try {
        const data = await run(models, 'getPatientNotificationsMock', 'getPatientNotifications', [req.user.id]);
        return res.json({ success: true, data });
      } catch (error) {
        return handleError(res, error, 'Failed to retrieve notifications');
      }
    },
    markNotificationRead: async (req, res) => {
      try {
        const data = await run(models, 'markPatientNotificationReadMock', 'markPatientNotificationRead', [req.user.id, req.params.id]);
        return res.json({ success: true, data });
      } catch (error) {
        return handleError(res, error, 'Failed to update notification');
      }
    },
    markAllNotificationsRead: async (req, res) => {
      try {
        await run(models, 'markAllPatientNotificationsReadMock', 'markAllPatientNotificationsRead', [req.user.id]);
        return res.json({ success: true, message: 'Notifications marked as read' });
      } catch (error) {
        return handleError(res, error, 'Failed to update notifications');
      }
    },
  };
}
