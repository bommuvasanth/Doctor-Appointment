import * as mockDB from '../mocks/mockData.js';
import { getAppointmentFeeBreakdown } from '../utils/appointmentFees.js';
import {
  getTodayInAppointmentTimeZone,
  isBookingHoldExpired,
  isChangeWindowOpen,
  isFutureAppointment,
} from '../utils/appointmentTime.js';

const ACTIVE_STATUSES = ['pending', 'confirmed'];

function isFutureSlot(slotDate, startTime) {
  return isFutureAppointment(slotDate, startTime);
}

function assertAppointmentCanChange(appointment, action) {
  if (!ACTIVE_STATUSES.includes(appointment.status) || !isFutureSlot(appointment.scheduledDate, appointment.startTime)) {
    throw new Error(`This appointment can no longer be ${action}`);
  }
  // Rule 1: no cancel/reschedule within 24 hours of booking
  if (!isBookingHoldExpired(appointment.createdAt)) {
    throw new Error('Appointments can only be cancelled or rescheduled 24 hours after booking');
  }
  // Rule 2: no cancel/reschedule when appointment is less than 24 hours away
  if (!isChangeWindowOpen(appointment.scheduledDate, appointment.startTime)) {
    throw new Error('Appointments can only be cancelled or rescheduled at least 24 hours before the scheduled time');
  }
}

function getPatientProfileRecord(userId) {
  return mockDB.findOne('patientProfiles', { userId: Number(userId) });
}

function findDoctor(doctorProfileId) {
  const profile = mockDB.findOne('doctorProfiles', { id: Number(doctorProfileId) });
  if (!profile || profile.approvalStatus !== 'approved') throw new Error('Doctor not found');
  const user = mockDB.findOne('users', { id: profile.userId });
  return {
    id: profile.id,
    fullName: profile.fullName || user?.fullName || user?.email || 'Doctor',
    specialty: profile.specialty || profile.specialization || '',
    qualification: profile.qualification || '',
    experience: profile.experience || 0,
    biography: profile.biography || profile.about || '',
    profileImageUrl: profile.profileImageUrl || null,
    consultationFee: profile.consultationFee || 0,
    adminCommissionRate: profile.adminCommissionRate || 0,
  };
}

function serializeFees(consultationFee, adminCommissionRate) {
  return getAppointmentFeeBreakdown(consultationFee, adminCommissionRate);
}

function getConfiguredCommissionRate() {
  const setting = mockDB.findOne('appSettings', { key: 'admin_commission_rate' });
  const rate = Number(setting?.value?.rate);
  return Number.isFinite(rate) ? rate : null;
}

export async function getPatientProfileMock(userId) {
  const user = mockDB.findOne('users', { id: Number(userId), role: 'patient' });
  const profile = getPatientProfileRecord(userId);
  if (!user || !profile) throw new Error('Patient not found');
  return {
    id: user.id,
    fullName: profile.fullName || user.fullName || '',
    email: user.email,
    phone: profile.contactNumber || user.phone || '',
  };
}

export async function updatePatientProfileMock(userId, data) {
  const user = mockDB.findOne('users', { id: Number(userId), role: 'patient' });
  const profile = getPatientProfileRecord(userId);
  if (!user || !profile) throw new Error('Patient not found');
  mockDB.update('patientProfiles', { id: profile.id }, {
    fullName: data.fullName.trim(),
    contactNumber: data.phone.trim(),
  });
  mockDB.update('users', { id: user.id }, { fullName: data.fullName.trim(), phone: data.phone.trim() });
  return getPatientProfileMock(userId);
}

export async function listDoctorsMock(search = '') {
  const term = search.trim().toLowerCase();
  const commissionRate = getConfiguredCommissionRate();
  return mockDB.findAll('doctorProfiles')
    .filter((profile) => profile.approvalStatus === 'approved')
    .map((profile) => findDoctor(profile.id))
    .map((doctor) => ({
      ...doctor,
      adminCommissionRate: commissionRate ?? doctor.adminCommissionRate,
      ...serializeFees(doctor.consultationFee, commissionRate ?? doctor.adminCommissionRate),
    }))
    .filter((doctor) => !term || `${doctor.fullName} ${doctor.specialty}`.toLowerCase().includes(term));
}

export async function getDoctorDetailsMock(doctorProfileId) {
  const doctor = findDoctor(doctorProfileId);
  const commissionRate = getConfiguredCommissionRate() ?? doctor.adminCommissionRate;
  return {
    ...doctor,
    adminCommissionRate: commissionRate,
    ...serializeFees(doctor.consultationFee, commissionRate),
  };
}

export async function getAvailableSlotsMock(doctorProfileId, fromDate = getTodayInAppointmentTimeZone()) {
  findDoctor(doctorProfileId);
  return mockDB.findAll('availabilitySlots', {
    doctorProfileId: Number(doctorProfileId),
  })
    .filter((slot) => slot.status === 'available' && slot.slotDate >= fromDate && isFutureSlot(slot.slotDate, slot.startTime))
    .filter((slot) => !mockDB.findAll('appointments', {
      availabilitySlotId: slot.id,
    }).some((appointment) => ACTIVE_STATUSES.includes(appointment.status)))
    .sort((a, b) => a.slotDate.localeCompare(b.slotDate) || a.startTime.localeCompare(b.startTime))
    .map(({ id, slotDate, startTime, endTime }) => ({ id, slotDate, startTime, endTime }));
}

export async function bookAppointmentMock(userId, data) {
  const slot = mockDB.findOne('availabilitySlots', { id: Number(data.availabilitySlotId) });
  if (!slot || slot.status !== 'available' || !isFutureSlot(slot.slotDate, slot.startTime)) {
    throw new Error('Appointment slot is no longer available');
  }
  const doctor = findDoctor(slot.doctorProfileId);
  if (mockDB.findAll('appointments', { availabilitySlotId: slot.id })
    .some((appointment) => ACTIVE_STATUSES.includes(appointment.status))) {
    throw new Error('Appointment slot is no longer available');
  }

  const TWENTY_FIVE_HOURS = 25 * 60 * 60 * 1000;
  const appointment = mockDB.create('appointments', {
    patientId: Number(userId),
    doctorProfileId: doctor.id,
    availabilitySlotId: slot.id,
    scheduledDate: slot.slotDate,
    startTime: slot.startTime,
    endTime: slot.endTime,
    consultationFeeSnapshot: doctor.consultationFee,
    adminCommissionRateSnapshot: getConfiguredCommissionRate() ?? doctor.adminCommissionRate,
    patientNotes: data.patientNotes?.trim() || null,
    status: 'pending',
    // Mock mode: backdate createdAt so the 24h booking hold is already expired,
    // allowing tests to exercise reschedule/cancel flows immediately.
    createdAt: new Date(Date.now() - TWENTY_FIVE_HOURS),
  });
  mockDB.create('notifications', {
    userId: Number(userId),
    type: 'appointment_booked',
    title: 'Appointment request sent',
    message: `Your appointment request for ${slot.slotDate} at ${slot.startTime} is pending confirmation.`,
    data: { appointmentId: appointment.id, status: appointment.status },
    readAt: null,
  });
  mockDB.create('notifications', {
    userId: Number(doctor.userId),
    type: 'appointment_booked',
    title: 'Appointment request received',
    message: `A patient requested an appointment for ${slot.slotDate} at ${slot.startTime}.`,
    data: { appointmentId: appointment.id, status: appointment.status },
    readAt: null,
  });
  return {
    ...appointment,
    ...serializeFees(appointment.consultationFeeSnapshot, appointment.adminCommissionRateSnapshot),
  };
}

function serializeAppointment(appointment) {
  const doctor = findDoctor(appointment.doctorProfileId);
  const prescription = mockDB.findOne('prescriptions', { appointmentId: appointment.id }) || null;
  return {
    id: appointment.id,
    scheduledDate: appointment.scheduledDate,
    startTime: appointment.startTime,
    endTime: appointment.endTime,
    status: appointment.status,
    patientNotes: appointment.patientNotes,
    consultationFee: appointment.consultationFeeSnapshot ?? doctor.consultationFee,
    adminCommissionRate: appointment.adminCommissionRateSnapshot ?? doctor.adminCommissionRate,
    ...serializeFees(
      appointment.consultationFeeSnapshot ?? doctor.consultationFee,
      appointment.adminCommissionRateSnapshot ?? doctor.adminCommissionRate,
    ),
    canBeChanged: ACTIVE_STATUSES.includes(appointment.status) &&
      isFutureSlot(appointment.scheduledDate, appointment.startTime) &&
      isBookingHoldExpired(appointment.createdAt) &&
      isChangeWindowOpen(appointment.scheduledDate, appointment.startTime),
    doctor: { id: doctor.id, fullName: doctor.fullName, specialty: doctor.specialty },
    prescription,
    createdAt: appointment.createdAt,
  };
}

export async function getPatientAppointmentsMock(userId) {
  return mockDB.findAll('appointments', { patientId: Number(userId) })
    .sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate) || b.startTime.localeCompare(a.startTime))
    .map(serializeAppointment);
}

export async function cancelPatientAppointmentMock(userId, appointmentId) {
  const appointment = mockDB.findOne('appointments', {
    id: Number(appointmentId),
    patientId: Number(userId),
  });
  if (!appointment) throw new Error('Appointment not found');
  assertAppointmentCanChange(appointment, 'cancelled');
  mockDB.update('appointments', { id: appointment.id }, { status: 'cancelled' });
  const doctorProfile = mockDB.findOne('doctorProfiles', { id: appointment.doctorProfileId });
  mockDB.create('notifications', {
    userId: doctorProfile.userId,
    type: 'appointment_cancelled',
    title: 'Appointment cancelled',
    message: 'A patient cancelled an appointment.',
    data: { appointmentId: appointment.id, status: 'cancelled' },
    readAt: null,
  });
  return { id: appointment.id, status: 'cancelled' };
}

export async function getPatientRescheduleSuggestionMock(userId, appointmentId) {
  const appointment = mockDB.findOne('appointments', {
    id: Number(appointmentId),
    patientId: Number(userId),
  });
  if (!appointment) throw new Error('Appointment not found');
  assertAppointmentCanChange(appointment, 'rescheduled');

  const slots = await getAvailableSlotsMock(appointment.doctorProfileId);
  return slots.find((slot) => slot.id !== appointment.availabilitySlotId) || null;
}

export async function reschedulePatientAppointmentMock(userId, appointmentId, data) {
  const appointment = mockDB.findOne('appointments', {
    id: Number(appointmentId),
    patientId: Number(userId),
  });
  if (!appointment) throw new Error('Appointment not found');
  assertAppointmentCanChange(appointment, 'rescheduled');
  if (Number(appointment.availabilitySlotId) === Number(data.availabilitySlotId)) {
    throw new Error('Select a different available slot');
  }

  const slot = mockDB.findOne('availabilitySlots', { id: Number(data.availabilitySlotId) });
  if (
    !slot ||
    slot.status !== 'available' ||
    Number(slot.doctorProfileId) !== Number(appointment.doctorProfileId) ||
    !isFutureSlot(slot.slotDate, slot.startTime)
  ) {
    throw new Error('Appointment slot is no longer available');
  }
  findDoctor(appointment.doctorProfileId);
  if (mockDB.findAll('appointments', { availabilitySlotId: slot.id })
    .some((existing) => existing.id !== appointment.id && ACTIVE_STATUSES.includes(existing.status))) {
    throw new Error('Appointment slot is no longer available');
  }

  mockDB.update('appointments', { id: appointment.id }, {
    availabilitySlotId: slot.id,
    scheduledDate: slot.slotDate,
    startTime: slot.startTime,
    endTime: slot.endTime,
  });
  const doctorProfile = mockDB.findOne('doctorProfiles', { id: appointment.doctorProfileId });
  [appointment.patientId, doctorProfile.userId].forEach((userId) => {
    mockDB.create('notifications', {
      userId,
      type: 'appointment_rescheduled',
      title: 'Appointment rescheduled',
      message: `Your appointment has been moved to ${slot.slotDate} at ${slot.startTime}.`,
      data: { appointmentId: appointment.id, scheduledDate: slot.slotDate, startTime: slot.startTime },
      readAt: null,
    });
  });
  return {
    id: appointment.id,
    scheduledDate: slot.slotDate,
    startTime: slot.startTime,
    endTime: slot.endTime,
    status: appointment.status,
    consultationFee: appointment.consultationFeeSnapshot,
    adminCommissionRate: appointment.adminCommissionRateSnapshot,
    ...serializeFees(appointment.consultationFeeSnapshot, appointment.adminCommissionRateSnapshot),
  };
}

export async function getPatientPrescriptionsMock(userId) {
  return mockDB.findAll('appointments', { patientId: Number(userId) })
    .map((appointment) => {
      const prescription = mockDB.findOne('prescriptions', { appointmentId: appointment.id });
      if (!prescription) return null;
      const doctor = findDoctor(appointment.doctorProfileId);
      return {
        ...prescription,
        appointment: {
          id: appointment.id,
          scheduledDate: appointment.scheduledDate,
          doctor: doctor.fullName,
          specialty: doctor.specialty,
        },
      };
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.issuedAt) - new Date(a.issuedAt));
}

export async function getPatientNotificationsMock(userId) {
  return mockDB.findAll('notifications', { userId: Number(userId) })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 50);
}

export async function markPatientNotificationReadMock(userId, notificationId) {
  const notification = mockDB.findOne('notifications', {
    id: Number(notificationId),
    userId: Number(userId),
  });
  if (!notification) throw new Error('Notification not found');
  if (!notification.readAt) mockDB.update('notifications', { id: notification.id }, { readAt: new Date() });
  return notification;
}

export async function markAllPatientNotificationsReadMock(userId) {
  mockDB.findAll('notifications', { userId: Number(userId) })
    .filter((notification) => !notification.readAt)
    .forEach((notification) => mockDB.update('notifications', { id: notification.id }, { readAt: new Date() }));
}
