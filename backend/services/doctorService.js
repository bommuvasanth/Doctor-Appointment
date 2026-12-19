/**
 * Doctor Service
 * Handles all doctor-related business logic and database operations
 */

import { Op } from 'sequelize';
import path from 'path';
import { isDoctorAppointmentTransitionAllowed } from '../utils/appointmentStatus.js';
import {
  getTodayInAppointmentTimeZone,
  isFutureAppointment,
} from '../utils/appointmentTime.js';
import {
  cancelUnsentAppointmentReminders,
  notifyAppointmentStatus,
  syncAppointmentReminders,
} from './notificationService.js';

function assertApprovedDoctor(profile) {
  if (profile.approvalStatus !== 'approved') {
    throw new Error('Only approved doctors can manage availability slots');
  }
}

/**
 * Get doctor profile by user ID
 * @param {Object} models - Sequelize models
 * @param {string} userId - User ID
 * @returns {Promise<Object>} - Doctor profile with user data
 */
export async function getDoctorProfile(models, userId) {
  const { User, DoctorProfile, DoctorCertificate } = models;

  const user = await User.findByPk(userId);
  if (!user || user.role !== 'doctor') {
    throw new Error('Doctor not found');
  }

  const doctorProfile = await DoctorProfile.findOne({
    where: { userId },
    include: [
      {
        model: DoctorCertificate,
        as: 'certificates',
        attributes: ['id', 'certificateName', 'verificationStatus', 'createdAt'],
      },
    ],
  });

  if (!doctorProfile) {
    throw new Error('Doctor profile not found');
  }

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    profile: {
      id: doctorProfile.id,
      specialty: doctorProfile.specialty,
      qualification: doctorProfile.qualification,
      experience: doctorProfile.experience,
      biography: doctorProfile.biography,
      profileImageUrl: doctorProfile.profileImageUrl,
      consultationFee: doctorProfile.consultationFee,
      approvalStatus: doctorProfile.approvalStatus,
      createdAt: doctorProfile.createdAt,
      updatedAt: doctorProfile.updatedAt,
    },
    certificates: doctorProfile.certificates,
  };
}

/**
 * Update doctor profile
 * @param {Object} models - Sequelize models
 * @param {string} userId - User ID
 * @param {Object} data - Update data
 * @returns {Promise<Object>} - Updated doctor profile
 */
export async function updateDoctorProfile(models, userId, data) {
  const { DoctorProfile } = models;

  const doctorProfile = await DoctorProfile.findOne({ where: { userId } });
  if (!doctorProfile) {
    throw new Error('Doctor profile not found');
  }

  // Update allowed fields
  const allowedFields = [
    'specialty',
    'qualification',
    'experience',
    'biography',
    'consultationFee',
  ];

  const updateData = {};
  allowedFields.forEach((field) => {
    if (data[field] !== undefined) {
      updateData[field] = data[field];
    }
  });

  await doctorProfile.update(updateData);

  return {
    id: doctorProfile.id,
    specialty: doctorProfile.specialty,
    qualification: doctorProfile.qualification,
    experience: doctorProfile.experience,
    biography: doctorProfile.biography,
    consultationFee: doctorProfile.consultationFee,
    approvalStatus: doctorProfile.approvalStatus,
    updatedAt: doctorProfile.updatedAt,
  };
}

/**
 * Upload doctor certificate
 * @param {Object} models - Sequelize models
 * @param {string} userId - User ID
 * @param {Object} fileData - File data from multer
 * @param {Object} certificateData - Certificate metadata
 * @returns {Promise<Object>} - Created certificate
 */
export async function uploadCertificate(models, userId, fileData, certificateData) {
  const { DoctorProfile, DoctorCertificate } = models;

  const doctorProfile = await DoctorProfile.findOne({ where: { userId } });
  if (!doctorProfile) {
    throw new Error('Doctor profile not found');
  }

  // Store relative path
  const documentUrl = `/uploads/certificates/${fileData.filename}`;

  const certificate = await DoctorCertificate.create({
    doctorProfileId: doctorProfile.id,
    certificateName: certificateData.certificateName || fileData.originalname,
    certificateNumber: certificateData.certificateNumber || null,
    issuingAuthority: certificateData.issuingAuthority || null,
    issuedOn: certificateData.issuedOn || null,
    expiresOn: certificateData.expiresOn || null,
    documentUrl,
    verificationStatus: 'pending',
  });

  return {
    id: certificate.id,
    certificateName: certificate.certificateName,
    certificateNumber: certificate.certificateNumber,
    issuingAuthority: certificate.issuingAuthority,
    issuedOn: certificate.issuedOn,
    expiresOn: certificate.expiresOn,
    verificationStatus: certificate.verificationStatus,
    createdAt: certificate.createdAt,
  };
}

/**
 * Get doctor certificates
 * @param {Object} models - Sequelize models
 * @param {string} userId - User ID
 * @returns {Promise<Array>} - List of certificates
 */
export async function getDoctorCertificates(models, userId) {
  const { DoctorProfile, DoctorCertificate } = models;

  const doctorProfile = await DoctorProfile.findOne({ where: { userId } });
  if (!doctorProfile) {
    throw new Error('Doctor profile not found');
  }

  const certificates = await DoctorCertificate.findAll({
    where: { doctorProfileId: doctorProfile.id },
    order: [['createdAt', 'DESC']],
  });

  return certificates.map((cert) => ({
    id: cert.id,
    certificateName: cert.certificateName,
    certificateNumber: cert.certificateNumber,
    issuingAuthority: cert.issuingAuthority,
    issuedOn: cert.issuedOn,
    expiresOn: cert.expiresOn,
    verificationStatus: cert.verificationStatus,
    createdAt: cert.createdAt,
  }));
}

export async function getDoctorCertificateDocument(models, userId, certificateId) {
  const { DoctorProfile, DoctorCertificate } = models;
  const doctorProfile = await DoctorProfile.findOne({ where: { userId } });
  if (!doctorProfile) throw new Error('Doctor profile not found');

  const certificate = await DoctorCertificate.findOne({
    where: { id: certificateId, doctorProfileId: doctorProfile.id },
    attributes: ['documentUrl'],
  });
  if (!certificate) throw new Error('Certificate not found or access denied');
  return { documentUrl: certificate.documentUrl };
}

/**
 * Delete doctor certificate
 * @param {Object} models - Sequelize models
 * @param {string} userId - User ID
 * @param {string} certificateId - Certificate ID
 * @returns {Promise<Object>} - Deleted certificate info
 */
export async function deleteCertificate(models, userId, certificateId) {
  const { DoctorProfile, DoctorCertificate } = models;

  const doctorProfile = await DoctorProfile.findOne({ where: { userId } });
  if (!doctorProfile) {
    throw new Error('Doctor profile not found');
  }

  const certificate = await DoctorCertificate.findOne({
    where: {
      id: certificateId,
      doctorProfileId: doctorProfile.id,
    },
  });

  if (!certificate) {
    throw new Error('Certificate not found or access denied');
  }

  const documentUrl = certificate.documentUrl;
  await certificate.destroy();

  return { documentUrl };
}

/**
 * Create availability slot
 * @param {Object} models - Sequelize models
 * @param {string} userId - User ID
 * @param {Object} slotData - Slot data
 * @returns {Promise<Object>} - Created slot
 */
export async function createAvailabilitySlot(models, userId, slotData) {
  const { DoctorProfile, AvailabilitySlot } = models;

  const doctorProfile = await DoctorProfile.findOne({ where: { userId } });
  if (!doctorProfile) {
    throw new Error('Doctor profile not found');
  }
  assertApprovedDoctor(doctorProfile);

  // Check for overlapping slots
  const overlappingSlot = await AvailabilitySlot.findOne({
    where: {
      doctorProfileId: doctorProfile.id,
      slotDate: slotData.slotDate,
      status: { [Op.ne]: 'cancelled' },
      [Op.or]: [
        {
          // New slot starts during existing slot
          startTime: {
            [Op.lt]: slotData.endTime,
          },
          endTime: {
            [Op.gt]: slotData.startTime,
          },
        },
      ],
    },
  });

  if (overlappingSlot) {
    throw new Error('This time slot overlaps with an existing availability slot');
  }

  const slot = await AvailabilitySlot.create({
    doctorProfileId: doctorProfile.id,
    slotDate: slotData.slotDate,
    startTime: slotData.startTime,
    endTime: slotData.endTime,
    status: 'available',
  });

  return {
    id: slot.id,
    slotDate: slot.slotDate,
    startTime: slot.startTime,
    endTime: slot.endTime,
    status: slot.status,
    createdAt: slot.createdAt,
  };
}

/**
 * Get doctor availability slots
 * @param {Object} models - Sequelize models
 * @param {string} userId - User ID
 * @param {Object} filters - Optional filters
 * @returns {Promise<Array>} - List of slots
 */
export async function getDoctorSlots(models, userId, filters = {}) {
  const { DoctorProfile, AvailabilitySlot, Appointment } = models;

  const doctorProfile = await DoctorProfile.findOne({ where: { userId } });
  if (!doctorProfile) {
    throw new Error('Doctor profile not found');
  }

  const where = { doctorProfileId: doctorProfile.id };

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.fromDate) {
    where.slotDate = { [Op.gte]: filters.fromDate };
  }

  const slots = await AvailabilitySlot.findAll({
    where,
    include: [
      {
        model: Appointment,
        as: 'appointments',
        required: false,
        where: {
          status: { [Op.in]: ['pending', 'confirmed'] },
        },
        attributes: ['id', 'status'],
      },
    ],
    order: [
      ['slotDate', 'ASC'],
      ['startTime', 'ASC'],
    ],
  });

  return slots.map((slot) => ({
    id: slot.id,
    slotDate: slot.slotDate,
    startTime: slot.startTime,
    endTime: slot.endTime,
    status: slot.status,
    isBooked: slot.appointments && slot.appointments.length > 0,
    createdAt: slot.createdAt,
  }));
}

/**
 * Update availability slot
 * @param {Object} models - Sequelize models
 * @param {string} userId - User ID
 * @param {string} slotId - Slot ID
 * @param {Object} updateData - Update data
 * @returns {Promise<Object>} - Updated slot
 */
export async function updateAvailabilitySlot(models, sequelize, userId, slotId, updateData) {
  const { DoctorProfile, AvailabilitySlot, Appointment } = models;

  return sequelize.transaction(async (transaction) => {
    const doctorProfile = await DoctorProfile.findOne({ where: { userId } });
    if (!doctorProfile) {
      throw new Error('Doctor profile not found');
    }
    assertApprovedDoctor(doctorProfile);

    const allowedFields = ['slotDate', 'startTime', 'endTime'];
    const safeUpdateData = Object.fromEntries(
      allowedFields
        .filter((field) => updateData[field] !== undefined)
        .map((field) => [field, updateData[field]]),
    );

    const slot = await AvailabilitySlot.findOne({
      where: {
        id: slotId,
        doctorProfileId: doctorProfile.id,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!slot) {
      throw new Error('Availability slot not found or access denied');
    }

    const activeAppointment = await Appointment.findOne({
      where: {
        availabilitySlotId: slot.id,
        status: { [Op.in]: ['pending', 'confirmed'] },
      },
      transaction,
    });
    if (activeAppointment) {
      throw new Error('Cannot modify a booked slot');
    }

    if (safeUpdateData.startTime || safeUpdateData.endTime || safeUpdateData.slotDate) {
      const startTime = safeUpdateData.startTime || slot.startTime;
      const endTime = safeUpdateData.endTime || slot.endTime;
      const slotDate = safeUpdateData.slotDate || slot.slotDate;

      const overlappingSlot = await AvailabilitySlot.findOne({
        where: {
          id: { [Op.ne]: slotId },
          doctorProfileId: doctorProfile.id,
          slotDate,
          status: { [Op.ne]: 'cancelled' },
          startTime: { [Op.lt]: endTime },
          endTime: { [Op.gt]: startTime },
        },
        transaction,
      });

      if (overlappingSlot) {
        throw new Error('This time slot overlaps with an existing availability slot');
      }
    }

    await slot.update(safeUpdateData, { transaction });

    return {
      id: slot.id,
      slotDate: slot.slotDate,
      startTime: slot.startTime,
      endTime: slot.endTime,
      status: slot.status,
      updatedAt: slot.updatedAt,
    };
  });
}

/**
 * Delete availability slot
 * @param {Object} models - Sequelize models
 * @param {string} userId - User ID
 * @param {string} slotId - Slot ID
 */
export async function deleteAvailabilitySlot(models, sequelize, userId, slotId) {
  const { DoctorProfile, AvailabilitySlot, Appointment } = models;

  return sequelize.transaction(async (transaction) => {
    const doctorProfile = await DoctorProfile.findOne({ where: { userId } });
    if (!doctorProfile) {
      throw new Error('Doctor profile not found');
    }
    assertApprovedDoctor(doctorProfile);

    const slot = await AvailabilitySlot.findOne({
      where: {
        id: slotId,
        doctorProfileId: doctorProfile.id,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!slot) {
      throw new Error('Availability slot not found or access denied');
    }

    const appointments = await Appointment.findAll({
      where: { availabilitySlotId: slot.id },
      attributes: ['id', 'status'],
      transaction,
    });
    if (appointments.some((appointment) => ['pending', 'confirmed'].includes(appointment.status))) {
      throw new Error('Cannot delete a booked slot');
    }

    if (appointments.length) {
      await slot.update({ status: 'cancelled' }, { transaction });
      return;
    }

    await slot.destroy({ transaction });
  });
}

/**
 * Get doctor dashboard statistics
 * @param {Object} models - Sequelize models
 * @param {string} userId - User ID
 * @returns {Promise<Object>} - Dashboard stats
 */
export async function getDoctorDashboard(models, userId) {
  const { DoctorProfile, Appointment, AvailabilitySlot } = models;

  const doctorProfile = await DoctorProfile.findOne({ where: { userId } });
  if (!doctorProfile) {
    throw new Error('Doctor profile not found');
  }

  // Get total appointments
  const totalAppointments = await Appointment.count({
    where: { doctorProfileId: doctorProfile.id },
  });

  // Get upcoming appointments
  const today = getTodayInAppointmentTimeZone();
  const upcomingAppointments = await Appointment.count({
    where: {
      doctorProfileId: doctorProfile.id,
      scheduledDate: { [Op.gte]: today },
      status: { [Op.in]: ['pending', 'confirmed'] },
    },
  });

  // Get completed appointments
  const completedAppointments = await Appointment.count({
    where: {
      doctorProfileId: doctorProfile.id,
      status: 'completed',
    },
  });

  // Get available slots
  const availableSlotRecords = await AvailabilitySlot.findAll({
    where: {
      doctorProfileId: doctorProfile.id,
      slotDate: { [Op.gte]: today },
      status: 'available',
    },
    include: [{
      model: Appointment,
      as: 'appointments',
      required: false,
      where: { status: { [Op.in]: ['pending', 'confirmed'] } },
      attributes: ['id'],
    }],
    attributes: ['slotDate', 'startTime'],
  });
  const availableSlots = availableSlotRecords.filter(
    (slot) => isFutureAppointment(slot.slotDate, slot.startTime) && slot.appointments.length === 0,
  ).length;

  return {
    approvalStatus: doctorProfile.approvalStatus,
    totalAppointments,
    upcomingAppointments,
    completedAppointments,
    availableSlots,
  };
}

/**
 * Get doctor appointments
 * @param {Object} models - Sequelize models
 * @param {string} userId - User ID
 * @param {Object} filters - Optional filters
 * @returns {Promise<Array>} - List of appointments
 */
export async function getDoctorAppointments(models, userId, filters = {}) {
  const { DoctorProfile, Appointment, User } = models;

  const doctorProfile = await DoctorProfile.findOne({ where: { userId } });
  if (!doctorProfile) {
    throw new Error('Doctor profile not found');
  }

  const where = { doctorProfileId: doctorProfile.id };

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.fromDate) {
    where.scheduledDate = { [Op.gte]: filters.fromDate };
  }

  const appointments = await Appointment.findAll({
    where,
    include: [
      {
        model: User,
        as: 'patient',
        attributes: ['id', 'fullName', 'email', 'phone'],
      },
    ],
    order: [
      ['scheduledDate', 'DESC'],
      ['startTime', 'DESC'],
    ],
  });

  return appointments.map((apt) => ({
    id: apt.id,
    scheduledDate: apt.scheduledDate,
    startTime: apt.startTime,
    endTime: apt.endTime,
    status: apt.status,
    patientNotes: apt.patientNotes,
    patient: {
      id: apt.patient.id,
      fullName: apt.patient.fullName,
      email: apt.patient.email,
      phone: apt.patient.phone,
    },
    createdAt: apt.createdAt,
  }));
}

export async function updateDoctorAppointmentStatus(models, sequelize, userId, appointmentId, status) {
  const { DoctorProfile, Appointment } = models;
  return sequelize.transaction(async (transaction) => {
    const doctorProfile = await DoctorProfile.findOne({ where: { userId }, transaction });
    if (!doctorProfile) throw new Error('Doctor profile not found');
    if (doctorProfile.approvalStatus !== 'approved') {
      throw new Error('Only approved doctors can update appointment statuses');
    }

    const appointment = await Appointment.findOne({
      where: { id: appointmentId, doctorProfileId: doctorProfile.id },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!appointment) throw new Error('Appointment not found or access denied');

    if (!isDoctorAppointmentTransitionAllowed(appointment.status, status)) {
      throw new Error('Invalid appointment status transition');
    }

    await appointment.update({ status }, { transaction });
    await notifyAppointmentStatus(
      models,
      appointment,
      status,
      [appointment.patientId, doctorProfile.userId],
      transaction,
    );
    if (status === 'confirmed') {
      await syncAppointmentReminders(models, appointment, doctorProfile.userId, transaction);
    } else {
      await cancelUnsentAppointmentReminders(models, appointment.id, transaction);
    }
    return { id: appointment.id, status: appointment.status };
  });
}

/**
 * Create prescription for appointment
 * @param {Object} models - Sequelize models
 * @param {string} userId - User ID (doctor)
 * @param {string} appointmentId - Appointment ID
 * @param {Object} prescriptionData - Prescription data
 * @returns {Promise<Object>} - Created prescription
 */
export async function createPrescription(models, userId, appointmentId, prescriptionData) {
  const { DoctorProfile, Appointment, Prescription } = models;

  const doctorProfile = await DoctorProfile.findOne({ where: { userId } });
  if (!doctorProfile) {
    throw new Error('Doctor profile not found');
  }

  // Verify appointment belongs to this doctor
  const appointment = await Appointment.findOne({
    where: {
      id: appointmentId,
      doctorProfileId: doctorProfile.id,
    },
  });

  if (!appointment) {
    throw new Error('Appointment not found or access denied');
  }
  if (!['confirmed', 'completed'].includes(appointment.status)) {
    throw new Error('Prescription can only be created for a confirmed or completed appointment');
  }

  // Check if prescription already exists
  const existingPrescription = await Prescription.findOne({
    where: { appointmentId },
  });

  if (existingPrescription) {
    throw new Error('Prescription already exists for this appointment');
  }

  // Validate medications array
  if (!Array.isArray(prescriptionData.medications) || prescriptionData.medications.length === 0) {
    throw new Error('At least one medication is required');
  }

  const prescription = await Prescription.create({
    appointmentId,
    instructions: prescriptionData.instructions || null,
    medications: prescriptionData.medications,
    issuedAt: new Date(),
  });

  return {
    id: prescription.id,
    appointmentId: prescription.appointmentId,
    instructions: prescription.instructions,
    medications: prescription.medications,
    issuedAt: prescription.issuedAt,
    createdAt: prescription.createdAt,
  };
}

/**
 * Get prescription by appointment ID
 * @param {Object} models - Sequelize models
 * @param {string} userId - User ID (doctor)
 * @param {string} appointmentId - Appointment ID
 * @returns {Promise<Object>} - Prescription
 */
export async function getPrescription(models, userId, appointmentId) {
  const { DoctorProfile, Appointment, Prescription } = models;

  const doctorProfile = await DoctorProfile.findOne({ where: { userId } });
  if (!doctorProfile) {
    throw new Error('Doctor profile not found');
  }

  // Verify appointment belongs to this doctor
  const appointment = await Appointment.findOne({
    where: {
      id: appointmentId,
      doctorProfileId: doctorProfile.id,
    },
  });

  if (!appointment) {
    throw new Error('Appointment not found or access denied');
  }

  const prescription = await Prescription.findOne({
    where: { appointmentId },
  });

  if (!prescription) {
    throw new Error('Prescription not found');
  }

  return {
    id: prescription.id,
    appointmentId: prescription.appointmentId,
    instructions: prescription.instructions,
    medications: prescription.medications,
    issuedAt: prescription.issuedAt,
    createdAt: prescription.createdAt,
  };
}
