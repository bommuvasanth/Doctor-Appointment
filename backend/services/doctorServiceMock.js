/**
 * Mock Doctor Service
 * Full in-memory implementation of all doctor operations.
 * Used when USE_MOCK_DATA=true so no PostgreSQL connection is needed.
 */

import * as mockDB from '../mocks/mockData.js';
import { isDoctorAppointmentTransitionAllowed } from '../utils/appointmentStatus.js';
import {
  getTodayInAppointmentTimeZone,
  isFutureAppointment,
} from '../utils/appointmentTime.js';

// ─── helpers ────────────────────────────────────────────────────────────────

function getDoctorProfile(userId) {
  return mockDB.findOne('doctorProfiles', { userId: parseInt(userId) });
}

function timesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart;
}

// ─── Dashboard ───────────────────────────────────────────────────────────────

export async function getDoctorDashboardMock(userId) {
  const profile = getDoctorProfile(userId);
  if (!profile) throw new Error('Doctor profile not found');

  const today = getTodayInAppointmentTimeZone();
  const appointments = mockDB.findAll('appointments', { doctorProfileId: profile.id });

  const totalAppointments = appointments.length;
  const upcomingAppointments = appointments.filter(
    (a) => a.scheduledDate >= today && ['pending', 'confirmed'].includes(a.status)
  ).length;
  const completedAppointments = appointments.filter((a) => a.status === 'completed').length;

  const slots = mockDB.findAll('availabilitySlots', { doctorProfileId: profile.id });
  const availableSlots = slots.filter(
    (slot) => slot.slotDate >= today &&
      slot.status === 'available' &&
      isFutureAppointment(slot.slotDate, slot.startTime) &&
      !mockDB.findAll('appointments', { availabilitySlotId: slot.id })
        .some((appointment) => ['pending', 'confirmed'].includes(appointment.status))
  ).length;

  return {
    approvalStatus: profile.approvalStatus,
    totalAppointments,
    upcomingAppointments,
    completedAppointments,
    availableSlots,
  };
}

// ─── Profile ─────────────────────────────────────────────────────────────────

export async function getDoctorProfileMock(userId) {
  const user = mockDB.findOne('users', { id: parseInt(userId) });
  if (!user || user.role !== 'doctor') throw new Error('Doctor not found');

  const profile = getDoctorProfile(userId);
  if (!profile) throw new Error('Doctor profile not found');

  const certificates = mockDB.findAll('certificates', { doctorProfileId: profile.id });

  return {
    id: user.id,
    fullName: profile.fullName || user.email,
    email: user.email,
    phone: profile.contactNumber || '',
    profile: {
      id: profile.id,
      specialty: profile.specialty || profile.specialization || '',
      qualification: profile.qualification || '',
      experience: profile.experience || 0,
      biography: profile.biography || profile.about || '',
      profileImageUrl: profile.profileImageUrl || null,
      consultationFee: profile.consultationFee || 0,
      approvalStatus: profile.approvalStatus,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    },
    certificates: certificates.map((certificate) => {
      const publicCertificate = { ...certificate };
      delete publicCertificate.documentUrl;
      return publicCertificate;
    }),
  };
}

export async function updateDoctorProfileMock(userId, data) {
  const profile = getDoctorProfile(userId);
  if (!profile) throw new Error('Doctor profile not found');

  const allowedFields = ['specialty', 'qualification', 'experience', 'biography', 'consultationFee', 'fullName', 'contactNumber'];
  const updateData = {};
  allowedFields.forEach((field) => {
    if (data[field] !== undefined) updateData[field] = data[field];
  });

  mockDB.update('doctorProfiles', { id: profile.id }, updateData);
  const updated = mockDB.findOne('doctorProfiles', { id: profile.id });

  return {
    id: updated.id,
    specialty: updated.specialty || updated.specialization || '',
    qualification: updated.qualification || '',
    experience: updated.experience || 0,
    biography: updated.biography || '',
    profileImageUrl: updated.profileImageUrl || null,
    consultationFee: updated.consultationFee || 0,
    approvalStatus: updated.approvalStatus,
    updatedAt: updated.updatedAt,
  };
}

// ─── Certificates ─────────────────────────────────────────────────────────────

export async function uploadCertificateMock(userId, fileData, certificateData) {
  const profile = getDoctorProfile(userId);
  if (!profile) throw new Error('Doctor profile not found');

  const documentUrl = `/uploads/certificates/${fileData.filename}`;

  const cert = mockDB.create('certificates', {
    doctorProfileId: profile.id,
    certificateName: certificateData.certificateName || fileData.originalname,
    certificateNumber: certificateData.certificateNumber || null,
    issuingAuthority: certificateData.issuingAuthority || null,
    issuedOn: certificateData.issuedOn || null,
    expiresOn: certificateData.expiresOn || null,
    documentUrl,
    verificationStatus: 'pending',
  });

  const publicCertificate = { ...cert };
  delete publicCertificate.documentUrl;
  return publicCertificate;
}

export async function getDoctorCertificatesMock(userId) {
  const profile = getDoctorProfile(userId);
  if (!profile) throw new Error('Doctor profile not found');

  return mockDB
    .findAll('certificates', { doctorProfileId: profile.id })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((certificate) => {
      const publicCertificate = { ...certificate };
      delete publicCertificate.documentUrl;
      return publicCertificate;
    });
}

export async function getDoctorCertificateDocumentMock(userId, certificateId) {
  const profile = getDoctorProfile(userId);
  if (!profile) throw new Error('Doctor profile not found');
  const certificate = mockDB.findOne('certificates', {
    id: parseInt(certificateId),
    doctorProfileId: profile.id,
  });
  if (!certificate) throw new Error('Certificate not found or access denied');
  return { documentUrl: certificate.documentUrl };
}

export async function deleteCertificateMock(userId, certificateId) {
  const profile = getDoctorProfile(userId);
  if (!profile) throw new Error('Doctor profile not found');

  const cert = mockDB.findOne('certificates', {
    id: parseInt(certificateId),
    doctorProfileId: profile.id,
  });

  if (!cert) throw new Error('Certificate not found or access denied');

  mockDB.destroy('certificates', { id: parseInt(certificateId) });
  return { documentUrl: cert.documentUrl };
}

// ─── Availability Slots ───────────────────────────────────────────────────────

export async function createAvailabilitySlotMock(userId, slotData) {
  const profile = getDoctorProfile(userId);
  if (!profile) throw new Error('Doctor profile not found');

  if (profile.approvalStatus !== 'approved') {
    throw new Error('Only approved doctors can manage availability slots');
  }

  // Check overlap
  const existing = mockDB.findAll('availabilitySlots', {
    doctorProfileId: profile.id,
  }).filter(
    (s) => s.slotDate === slotData.slotDate && s.status !== 'cancelled'
  );

  const hasOverlap = existing.some((s) =>
    timesOverlap(slotData.startTime, slotData.endTime, s.startTime, s.endTime)
  );

  if (hasOverlap) throw new Error('This time slot overlaps with an existing availability slot');

  const slot = mockDB.create('availabilitySlots', {
    doctorProfileId: profile.id,
    slotDate: slotData.slotDate,
    startTime: slotData.startTime,
    endTime: slotData.endTime,
    status: 'available',
  });

  return slot;
}

export async function getDoctorSlotsMock(userId, filters = {}) {
  const profile = getDoctorProfile(userId);
  if (!profile) throw new Error('Doctor profile not found');

  let slots = mockDB.findAll('availabilitySlots', { doctorProfileId: profile.id });

  if (filters.status) slots = slots.filter((s) => s.status === filters.status);
  if (filters.fromDate) slots = slots.filter((s) => s.slotDate >= filters.fromDate);

  // Check if each slot is booked
  const appointments = mockDB.findAll('appointments', { doctorProfileId: profile.id });
  return slots
    .sort((a, b) => a.slotDate.localeCompare(b.slotDate) || a.startTime.localeCompare(b.startTime))
    .map((slot) => {
      const isBooked = appointments.some(
        (apt) =>
          apt.availabilitySlotId === slot.id &&
          ['pending', 'confirmed'].includes(apt.status)
      );
      return { ...slot, isBooked };
    });
}

export async function updateAvailabilitySlotMock(userId, slotId, updateData) {
  const profile = getDoctorProfile(userId);
  if (!profile) throw new Error('Doctor profile not found');

  if (profile.approvalStatus !== 'approved') {
    throw new Error('Only approved doctors can manage availability slots');
  }

  const slot = mockDB.findOne('availabilitySlots', {
    id: parseInt(slotId),
    doctorProfileId: profile.id,
  });

  if (!slot) throw new Error('Availability slot not found or access denied');

  // Check if booked
  const appointments = mockDB.findAll('appointments', { doctorProfileId: profile.id });
  const isBooked = appointments.some(
    (a) => a.availabilitySlotId === slot.id && ['pending', 'confirmed'].includes(a.status)
  );
  if (isBooked) throw new Error('Cannot modify a booked slot');

  // Check overlap excluding this slot
  if (updateData.startTime || updateData.endTime || updateData.slotDate) {
    const startTime = updateData.startTime || slot.startTime;
    const endTime = updateData.endTime || slot.endTime;
    const slotDate = updateData.slotDate || slot.slotDate;

    const existing = mockDB
      .findAll('availabilitySlots', { doctorProfileId: profile.id })
      .filter((s) => s.id !== slot.id && s.slotDate === slotDate && s.status !== 'cancelled');

    const hasOverlap = existing.some((s) =>
      timesOverlap(startTime, endTime, s.startTime, s.endTime)
    );
    if (hasOverlap) throw new Error('This time slot overlaps with an existing availability slot');
  }

  const allowedFields = ['slotDate', 'startTime', 'endTime'];
  const safeUpdateData = Object.fromEntries(
    allowedFields
      .filter((field) => updateData[field] !== undefined)
      .map((field) => [field, updateData[field]]),
  );
  mockDB.update('availabilitySlots', { id: parseInt(slotId) }, safeUpdateData);
  return mockDB.findOne('availabilitySlots', { id: parseInt(slotId) });
}

export async function deleteAvailabilitySlotMock(userId, slotId) {
  const profile = getDoctorProfile(userId);
  if (!profile) throw new Error('Doctor profile not found');

  if (profile.approvalStatus !== 'approved') {
    throw new Error('Only approved doctors can manage availability slots');
  }

  const slot = mockDB.findOne('availabilitySlots', {
    id: parseInt(slotId),
    doctorProfileId: profile.id,
  });

  if (!slot) throw new Error('Availability slot not found or access denied');

  const appointments = mockDB.findAll('appointments', {
    doctorProfileId: profile.id,
    availabilitySlotId: slot.id,
  });
  if (appointments.some((appointment) => ['pending', 'confirmed'].includes(appointment.status))) {
    throw new Error('Cannot delete a booked slot');
  }
  if (appointments.length) {
    mockDB.update('availabilitySlots', { id: slot.id }, { status: 'cancelled' });
    return;
  }
  mockDB.destroy('availabilitySlots', { id: parseInt(slotId) });
}

// ─── Appointments ─────────────────────────────────────────────────────────────

export async function getDoctorAppointmentsMock(userId, filters = {}) {
  const profile = getDoctorProfile(userId);
  if (!profile) throw new Error('Doctor profile not found');

  let appointments = mockDB.findAll('appointments', { doctorProfileId: profile.id });

  if (filters.status) appointments = appointments.filter((a) => a.status === filters.status);
  if (filters.fromDate) appointments = appointments.filter((a) => a.scheduledDate >= filters.fromDate);

  // Enrich with patient data
  return appointments
    .sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate))
    .map((apt) => {
      const patient = mockDB.findOne('users', { id: apt.patientId });
      const patientProfile = mockDB.findOne('patientProfiles', { userId: apt.patientId });
      return {
        ...apt,
        patient: {
          id: patient?.id,
          fullName: patientProfile?.fullName || patient?.email || 'Unknown',
          email: patient?.email || '',
          phone: patientProfile?.contactNumber || '',
        },
      };
    });
}

export async function updateDoctorAppointmentStatusMock(userId, appointmentId, status) {
  const profile = getDoctorProfile(userId);
  if (!profile) throw new Error('Doctor profile not found');
  if (profile.approvalStatus !== 'approved') {
    throw new Error('Only approved doctors can update appointment statuses');
  }
  const appointment = mockDB.findOne('appointments', {
    id: parseInt(appointmentId),
    doctorProfileId: profile.id,
  });
  if (!appointment) throw new Error('Appointment not found or access denied');

  if (!isDoctorAppointmentTransitionAllowed(appointment.status, status)) {
    throw new Error('Invalid appointment status transition');
  }
  mockDB.update('appointments', { id: appointment.id }, { status });
  const isConfirmed = status === 'confirmed';
  const isCompleted = status === 'completed';
  [appointment.patientId, profile.userId].forEach((recipientId) => {
    mockDB.create('notifications', {
      userId: recipientId,
      type: isConfirmed ? 'appointment_confirmed' : isCompleted ? 'appointment_completed' : 'appointment_status_updated',
      title: isConfirmed ? 'Appointment confirmed' : isCompleted ? 'Appointment completed' : 'Appointment status updated',
      message: isConfirmed
        ? `Your appointment for ${appointment.scheduledDate} at ${appointment.startTime} has been confirmed.`
        : isCompleted
          ? 'Your appointment has been marked as completed.'
          : `Your appointment status is now ${status.replace('_', ' ')}.`,
      data: { appointmentId: appointment.id, status },
      readAt: null,
    });
  });
  return { id: appointment.id, status };
}

// ─── Prescriptions ────────────────────────────────────────────────────────────

export async function createPrescriptionMock(userId, appointmentId, prescriptionData) {
  const profile = getDoctorProfile(userId);
  if (!profile) throw new Error('Doctor profile not found');

  const appointment = mockDB.findOne('appointments', {
    id: parseInt(appointmentId),
    doctorProfileId: profile.id,
  });
  if (!appointment) throw new Error('Appointment not found or access denied');
  if (!['confirmed', 'completed'].includes(appointment.status)) {
    throw new Error('Prescription can only be created for a confirmed or completed appointment');
  }

  const existing = mockDB.findOne('prescriptions', { appointmentId: parseInt(appointmentId) });
  if (existing) throw new Error('Prescription already exists for this appointment');

  if (!Array.isArray(prescriptionData.medications) || prescriptionData.medications.length === 0) {
    throw new Error('At least one medication is required');
  }

  const prescription = mockDB.create('prescriptions', {
    appointmentId: parseInt(appointmentId),
    instructions: prescriptionData.instructions || null,
    medications: prescriptionData.medications,
    issuedAt: new Date(),
  });

  return prescription;
}

export async function getPrescriptionMock(userId, appointmentId) {
  const profile = getDoctorProfile(userId);
  if (!profile) throw new Error('Doctor profile not found');

  const appointment = mockDB.findOne('appointments', {
    id: parseInt(appointmentId),
    doctorProfileId: profile.id,
  });
  if (!appointment) throw new Error('Appointment not found or access denied');

  const prescription = mockDB.findOne('prescriptions', { appointmentId: parseInt(appointmentId) });
  if (!prescription) throw new Error('Prescription not found');

  return prescription;
}

// ─── Single Appointment ───────────────────────────────────────────────────────

export async function getAppointmentByIdMock(userId, appointmentId) {
  const profile = getDoctorProfile(userId);
  if (!profile) throw new Error('Doctor profile not found');

  const appointment = mockDB.findOne('appointments', {
    id: parseInt(appointmentId),
    doctorProfileId: profile.id,
  });
  if (!appointment) throw new Error('Appointment not found or access denied');

  const patient = mockDB.findOne('users', { id: appointment.patientId });
  const patientProfile = mockDB.findOne('patientProfiles', { userId: appointment.patientId });

  return {
    ...appointment,
    patient: {
      id: patient?.id,
      fullName: patientProfile?.fullName || patient?.email || 'Unknown',
      email: patient?.email || '',
      phone: patientProfile?.contactNumber || '',
    },
  };
}
