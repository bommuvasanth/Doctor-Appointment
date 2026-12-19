import { Op } from 'sequelize';
import { getAppointmentFeeBreakdown } from '../utils/appointmentFees.js';
import {
  getTodayInAppointmentTimeZone,
  isAppointmentEnded,
  isBookingHoldExpired,
  isChangeWindowOpen,
  isFutureAppointment,
} from '../utils/appointmentTime.js';
import {
  cancelUnsentAppointmentReminders,
  createNotificationOnce,
  syncAppointmentReminders,
} from './notificationService.js';

const ACTIVE_STATUSES = ['pending', 'confirmed'];

function getToday() {
  return getTodayInAppointmentTimeZone();
}

function isFutureSlot(slotDate, startTime) {
  return isFutureAppointment(slotDate, startTime);
}

function serializeDoctor(profile, commissionRate = profile.adminCommissionRate) {
  const feeBreakdown = getAppointmentFeeBreakdown(profile.consultationFee, commissionRate);
  return {
    id: profile.id,
    fullName: profile.user.fullName,
    specialty: profile.specialty,
    qualification: profile.qualification,
    experience: profile.experience,
    biography: profile.biography,
    profileImageUrl: profile.profileImageUrl,
    consultationFee: profile.consultationFee,
    adminCommissionRate: commissionRate,
    ...feeBreakdown,
  };
}

function canAutoRescheduleUnavailable(appointment) {
  return ACTIVE_STATUSES.includes(appointment.status) &&
    isAppointmentEnded(appointment.scheduledDate, appointment.endTime);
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

async function getConfiguredCommissionRate(models, transaction) {
  const setting = await models.AppSetting.findOne({
    where: { key: 'admin_commission_rate' },
    transaction,
  });
  const rate = Number(setting?.value?.rate);
  return Number.isFinite(rate) ? rate : null;
}

async function getApprovedDoctor(models, doctorProfileId) {
  const profile = await models.DoctorProfile.findOne({
    where: { id: doctorProfileId, approvalStatus: 'approved' },
    include: [{ model: models.User, as: 'user', attributes: ['id', 'fullName'] }],
  });
  if (!profile) throw new Error('Doctor not found');
  return profile;
}

export async function getPatientProfile(models, userId) {
  const user = await models.User.findOne({ where: { id: userId, role: 'patient' } });
  if (!user) throw new Error('Patient not found');
  return { id: user.id, fullName: user.fullName, email: user.email, phone: user.phone };
}

export async function updatePatientProfile(models, userId, data) {
  const user = await models.User.findOne({ where: { id: userId, role: 'patient' } });
  if (!user) throw new Error('Patient not found');
  await user.update({ fullName: data.fullName.trim(), phone: data.phone.trim() });
  return { id: user.id, fullName: user.fullName, email: user.email, phone: user.phone };
}

export async function listDoctors(models, search = '') {
  const where = { approvalStatus: 'approved' };
  const profiles = await models.DoctorProfile.findAll({
    where,
    include: [{
      model: models.User,
      as: 'user',
      attributes: ['id', 'fullName'],
      where: search ? { fullName: { [Op.iLike]: `%${search}%` } } : undefined,
    }],
    order: [['specialty', 'ASC'], ['createdAt', 'DESC']],
  });
  const normalizedSearch = search.trim().toLowerCase();
  const commissionRate = await getConfiguredCommissionRate(models);
  return profiles
    .map((profile) => serializeDoctor(profile, commissionRate ?? profile.adminCommissionRate))
    .filter((doctor) => !normalizedSearch || doctor.specialty.toLowerCase().includes(normalizedSearch));
}

export async function getDoctorDetails(models, doctorProfileId) {
  const [profile, commissionRate] = await Promise.all([
    getApprovedDoctor(models, doctorProfileId),
    getConfiguredCommissionRate(models),
  ]);
  return serializeDoctor(profile, commissionRate ?? profile.adminCommissionRate);
}

export async function getAvailableSlots(models, doctorProfileId, fromDate = getToday()) {
  await getApprovedDoctor(models, doctorProfileId);
  const slots = await models.AvailabilitySlot.findAll({
    where: {
      doctorProfileId,
      status: 'available',
      slotDate: { [Op.gte]: fromDate },
    },
    include: [{
      model: models.Appointment,
      as: 'appointments',
      required: false,
      where: { status: { [Op.in]: ACTIVE_STATUSES } },
      attributes: ['id'],
    }],
    order: [['slotDate', 'ASC'], ['startTime', 'ASC']],
  });
  return slots
    .filter((slot) => isFutureSlot(slot.slotDate, slot.startTime) && !slot.appointments.length)
    .map((slot) => ({
      id: slot.id,
      slotDate: slot.slotDate,
      startTime: slot.startTime,
      endTime: slot.endTime,
    }));
}

export async function bookAppointment(models, sequelize, patientId, data) {
  return sequelize.transaction(async (transaction) => {
    const slot = await models.AvailabilitySlot.findByPk(data.availabilitySlotId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!slot || slot.status !== 'available' || !isFutureSlot(slot.slotDate, slot.startTime)) {
      throw new Error('Appointment slot is no longer available');
    }

    const doctor = await models.DoctorProfile.findOne({
      where: { id: slot.doctorProfileId, approvalStatus: 'approved' },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!doctor) throw new Error('Doctor not found');
    const configuredCommission = await getConfiguredCommissionRate(models, transaction);

    const existing = await models.Appointment.findOne({
      where: {
        availabilitySlotId: slot.id,
        status: { [Op.in]: ACTIVE_STATUSES },
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (existing) throw new Error('Appointment slot is no longer available');

    const appointment = await models.Appointment.create({
      patientId,
      doctorProfileId: doctor.id,
      availabilitySlotId: slot.id,
      scheduledDate: slot.slotDate,
      startTime: slot.startTime,
      endTime: slot.endTime,
      consultationFeeSnapshot: doctor.consultationFee,
      adminCommissionRateSnapshot: configuredCommission ?? doctor.adminCommissionRate,
      patientNotes: data.patientNotes?.trim() || null,
      status: 'pending',
    }, { transaction });

    const requestNotice = {
      type: 'appointment_booked',
      title: 'Appointment request received',
      message: `A patient requested an appointment for ${slot.slotDate} at ${String(slot.startTime).slice(0, 5)}.`,
      data: { appointmentId: appointment.id, status: appointment.status },
    };
    await createNotificationOnce(models, {
      ...requestNotice,
      userId: patientId,
      dedupeKey: `appointment-booked:${appointment.id}:${patientId}`,
      title: 'Appointment request sent',
      message: `Your appointment request for ${slot.slotDate} at ${String(slot.startTime).slice(0, 5)} is pending confirmation.`,
    }, transaction);
    await createNotificationOnce(models, {
      ...requestNotice,
      userId: doctor.userId,
      dedupeKey: `appointment-booked:${appointment.id}:${doctor.userId}`,
    }, transaction);

    return {
      ...appointment.toJSON(),
      ...getAppointmentFeeBreakdown(
        appointment.consultationFeeSnapshot,
        appointment.adminCommissionRateSnapshot,
      ),
    };
  });
}

export async function getPatientAppointments(models, patientId) {
  const appointments = await models.Appointment.findAll({
    where: { patientId },
    include: [
      {
        model: models.DoctorProfile,
        as: 'doctorProfile',
        include: [{ model: models.User, as: 'user', attributes: ['fullName'] }],
      },
      { model: models.Prescription, as: 'prescription', required: false },
    ],
    order: [['scheduledDate', 'DESC'], ['startTime', 'DESC']],
  });
  return appointments.map((appointment) => ({
    id: appointment.id,
    scheduledDate: appointment.scheduledDate,
    startTime: appointment.startTime,
    endTime: appointment.endTime,
    status: appointment.status,
    patientNotes: appointment.patientNotes,
    consultationFee: appointment.consultationFeeSnapshot,
    adminCommissionRate: appointment.adminCommissionRateSnapshot,
    ...getAppointmentFeeBreakdown(
      appointment.consultationFeeSnapshot,
      appointment.adminCommissionRateSnapshot,
    ),
    canBeChanged: ACTIVE_STATUSES.includes(appointment.status) &&
      isFutureSlot(appointment.scheduledDate, appointment.startTime) &&
      isBookingHoldExpired(appointment.createdAt) &&
      isChangeWindowOpen(appointment.scheduledDate, appointment.startTime),
    canAutoReschedule: canAutoRescheduleUnavailable(appointment),
    doctor: {
      id: appointment.doctorProfile.id,
      fullName: appointment.doctorProfile.user.fullName,
      specialty: appointment.doctorProfile.specialty,
    },
    prescription: appointment.prescription,
    createdAt: appointment.createdAt,
  }));
}

export async function cancelPatientAppointment(models, sequelize, patientId, appointmentId) {
  return sequelize.transaction(async (transaction) => {
    const appointment = await models.Appointment.findOne({
      where: { id: appointmentId, patientId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!appointment) throw new Error('Appointment not found');
    assertAppointmentCanChange(appointment, 'cancelled');

    await appointment.update({ status: 'cancelled' }, { transaction });
    const doctor = await models.DoctorProfile.findByPk(appointment.doctorProfileId, {
      include: [{ model: models.User, as: 'user', attributes: ['id'] }],
      transaction,
    });
    await cancelUnsentAppointmentReminders(models, appointment.id, transaction);
    await createNotificationOnce(models, {
      userId: doctor.user.id,
      dedupeKey: `appointment-cancelled:${appointment.id}:${doctor.user.id}`,
      type: 'appointment_cancelled',
      title: 'Appointment cancelled',
      message: 'A patient cancelled an appointment.',
      data: { appointmentId: appointment.id, status: appointment.status },
    }, transaction);
    return { id: appointment.id, status: appointment.status };
  });
}

export async function getPatientRescheduleSuggestion(models, patientId, appointmentId) {
  const appointment = await models.Appointment.findOne({ where: { id: appointmentId, patientId } });
  if (!appointment) throw new Error('Appointment not found');
  if (!canAutoRescheduleUnavailable(appointment)) {
    assertAppointmentCanChange(appointment, 'rescheduled');
  }

  const slots = await getAvailableSlots(models, appointment.doctorProfileId);
  return slots.find((slot) => slot.id !== appointment.availabilitySlotId) || null;
}

export async function reschedulePatientAppointment(models, sequelize, patientId, appointmentId, data) {
  return sequelize.transaction(async (transaction) => {
    const appointment = await models.Appointment.findOne({
      where: { id: appointmentId, patientId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!appointment) throw new Error('Appointment not found');
    if (!canAutoRescheduleUnavailable(appointment)) {
      assertAppointmentCanChange(appointment, 'rescheduled');
    }
    if (appointment.availabilitySlotId === data.availabilitySlotId) {
      throw new Error('Select a different available slot');
    }

    const slot = await models.AvailabilitySlot.findByPk(data.availabilitySlotId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (
      !slot ||
      slot.status !== 'available' ||
      slot.doctorProfileId !== appointment.doctorProfileId ||
      !isFutureSlot(slot.slotDate, slot.startTime)
    ) {
      throw new Error('Appointment slot is no longer available');
    }

    const doctor = await models.DoctorProfile.findOne({
      where: { id: appointment.doctorProfileId, approvalStatus: 'approved' },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!doctor) throw new Error('Doctor not found');

    const existing = await models.Appointment.findOne({
      where: {
        availabilitySlotId: slot.id,
        id: { [Op.ne]: appointment.id },
        status: { [Op.in]: ACTIVE_STATUSES },
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (existing) throw new Error('Appointment slot is no longer available');

    await appointment.update({
      availabilitySlotId: slot.id,
      scheduledDate: slot.slotDate,
      startTime: slot.startTime,
      endTime: slot.endTime,
    }, { transaction });
    await syncAppointmentReminders(models, appointment, doctor.userId, transaction);
    for (const userId of [...new Set([patientId, doctor.userId])]) {
      await createNotificationOnce(models, {
        userId,
        dedupeKey: `appointment-rescheduled:${appointment.id}:${slot.slotDate}:${slot.startTime}:${userId}`,
        type: 'appointment_rescheduled',
        title: 'Appointment rescheduled',
        message: `Your appointment has been moved to ${slot.slotDate} at ${String(slot.startTime).slice(0, 5)}.`,
        data: { appointmentId: appointment.id, scheduledDate: slot.slotDate, startTime: slot.startTime },
      }, transaction);
    }

    return {
      id: appointment.id,
      scheduledDate: appointment.scheduledDate,
      startTime: appointment.startTime,
      endTime: appointment.endTime,
      status: appointment.status,
      consultationFee: appointment.consultationFeeSnapshot,
      adminCommissionRate: appointment.adminCommissionRateSnapshot,
      ...getAppointmentFeeBreakdown(
        appointment.consultationFeeSnapshot,
        appointment.adminCommissionRateSnapshot,
      ),
    };
  });
}

export async function getPatientPrescriptions(models, patientId) {
  const appointments = await models.Appointment.findAll({
    where: { patientId },
    include: [
      { model: models.Prescription, as: 'prescription', required: true },
      {
        model: models.DoctorProfile,
        as: 'doctorProfile',
        include: [{ model: models.User, as: 'user', attributes: ['fullName'] }],
      },
    ],
    order: [[{ model: models.Prescription, as: 'prescription' }, 'issuedAt', 'DESC']],
  });
  return appointments.map((appointment) => ({
    ...appointment.prescription.toJSON(),
    appointment: {
      id: appointment.id,
      scheduledDate: appointment.scheduledDate,
      doctor: appointment.doctorProfile.user.fullName,
      specialty: appointment.doctorProfile.specialty,
    },
  }));
}

export async function getPatientNotifications(models, userId) {
  return models.Notification.findAll({
    where: { userId },
    order: [['createdAt', 'DESC']],
    limit: 50,
  });
}

export async function markPatientNotificationRead(models, userId, notificationId) {
  const notification = await models.Notification.findOne({ where: { id: notificationId, userId } });
  if (!notification) throw new Error('Notification not found');
  if (!notification.readAt) await notification.update({ readAt: new Date() });
  return notification;
}

export async function markAllPatientNotificationsRead(models, userId) {
  await models.Notification.update(
    { readAt: new Date() },
    { where: { userId, readAt: null } },
  );
}
