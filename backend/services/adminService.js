import { Op } from 'sequelize';
import { isAdminAppointmentTransitionAllowed } from '../utils/appointmentStatus.js';
import {
  cancelUnsentAppointmentReminders,
  notifyAppointmentStatus,
  syncAppointmentReminders,
} from './notificationService.js';

const COMMISSION_SETTING = 'admin_commission_rate';
const BRANDING_SETTING = 'platform_name';
const DEFAULT_BRANDING = { brandName: 'HealthCare', logoUrl: null };
const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled', 'rejected', 'no_show'];

function settingRate(setting) {
  if (!setting) return null;
  const rate = Number(setting.value?.rate);
  return Number.isFinite(rate) ? rate : null;
}

function normalizeBranding(setting) {
  return {
    brandName: setting?.value?.label || DEFAULT_BRANDING.brandName,
    logoUrl: setting?.value?.logoUrl || null,
  };
}

export async function getAdminDashboard(models) {
  const { User, DoctorProfile, Appointment } = models;
  const [
    patients,
    doctors,
    activeUsers,
    pendingDoctors,
    approvedDoctors,
    rejectedDoctors,
    appointments,
    pendingAppointments,
    completedAppointments,
  ] = await Promise.all([
    User.count({ where: { role: 'patient' } }),
    User.count({ where: { role: 'doctor' } }),
    User.count({ where: { isActive: true, role: { [Op.in]: ['patient', 'doctor'] } } }),
    DoctorProfile.count({ where: { approvalStatus: 'pending' } }),
    DoctorProfile.count({ where: { approvalStatus: 'approved' } }),
    DoctorProfile.count({ where: { approvalStatus: 'rejected' } }),
    Appointment.count(),
    Appointment.count({ where: { status: 'pending' } }),
    Appointment.count({ where: { status: 'completed' } }),
  ]);
  return {
    patients,
    doctors,
    activeUsers,
    pendingDoctors,
    approvedDoctors,
    rejectedDoctors,
    appointments,
    pendingAppointments,
    completedAppointments,
  };
}

export async function getDoctorApplications(models, status = 'pending') {
  const profiles = await models.DoctorProfile.findAll({
    where: status === 'all' ? {} : { approvalStatus: status },
    include: [
      { model: models.User, as: 'user', attributes: ['id', 'fullName', 'email', 'phone', 'isActive'] },
      {
        model: models.DoctorCertificate,
        as: 'certificates',
        attributes: ['id', 'certificateName', 'verificationStatus'],
      },
    ],
    order: [['createdAt', 'DESC']],
    limit: 100,
  });
  return profiles.map((profile) => ({
    id: profile.id,
    fullName: profile.user.fullName,
    email: profile.user.email,
    phone: profile.user.phone,
    specialty: profile.specialty,
    qualification: profile.qualification,
    experience: profile.experience,
    biography: profile.biography,
    consultationFee: profile.consultationFee,
    approvalStatus: profile.approvalStatus,
    rejectionReason: profile.rejectionReason,
    certificates: profile.certificates,
    createdAt: profile.createdAt,
  }));
}

export async function getDoctorCertificateDocument(models, doctorProfileId, certificateId) {
  const certificate = await models.DoctorCertificate.findOne({
    where: { id: certificateId, doctorProfileId },
    attributes: ['documentUrl'],
  });
  if (!certificate) throw new Error('Certificate not found');
  return { documentUrl: certificate.documentUrl };
}

export async function reviewDoctorApplication(models, sequelize, doctorProfileId, status, rejectionReason) {
  return sequelize.transaction(async (transaction) => {
    const profile = await models.DoctorProfile.findByPk(doctorProfileId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!profile) throw new Error('Doctor application not found');

    await profile.update({
      approvalStatus: status,
      rejectionReason: status === 'rejected' ? rejectionReason.trim() : null,
    }, { transaction });
    await models.Notification.create({
      userId: profile.userId,
      type: `doctor_application_${status}`,
      title: status === 'approved' ? 'Doctor application approved' : 'Doctor application rejected',
      message: status === 'approved'
        ? 'Your doctor application has been approved.'
        : `Your doctor application was rejected: ${rejectionReason.trim()}`,
      data: { doctorProfileId: profile.id, status },
    }, { transaction });
    return {
      id: profile.id,
      approvalStatus: profile.approvalStatus,
      rejectionReason: profile.rejectionReason,
    };
  });
}

export async function getManagedUsers(models) {
  const users = await models.User.findAll({
    where: { role: { [Op.in]: ['patient', 'doctor'] } },
    attributes: ['id', 'fullName', 'email', 'phone', 'role', 'isActive', 'createdAt'],
    include: [{
      model: models.DoctorProfile,
      as: 'doctorProfile',
      attributes: ['specialty', 'approvalStatus'],
      required: false,
    }],
    order: [['createdAt', 'DESC']],
    limit: 200,
  });
  return users.map((user) => user.toJSON());
}

export async function updateManagedUserStatus(models, userId, isActive) {
  const user = await models.User.findOne({
    where: { id: userId, role: { [Op.in]: ['patient', 'doctor'] } },
  });
  if (!user) throw new Error('User not found');
  await user.update({ isActive });
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  };
}

export async function getManagedAppointments(models, status) {
  const appointments = await models.Appointment.findAll({
    where: status && status !== 'all' ? { status } : {},
    include: [
      { model: models.User, as: 'patient', attributes: ['id', 'fullName', 'email'] },
      {
        model: models.DoctorProfile,
        as: 'doctorProfile',
        attributes: ['id', 'specialty'],
        include: [{ model: models.User, as: 'user', attributes: ['fullName'] }],
      },
    ],
    order: [['scheduledDate', 'DESC'], ['startTime', 'DESC']],
    limit: 200,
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
    patient: appointment.patient,
    doctor: {
      id: appointment.doctorProfile.id,
      fullName: appointment.doctorProfile.user.fullName,
      specialty: appointment.doctorProfile.specialty,
    },
  }));
}

export async function updateManagedAppointmentStatus(models, sequelize, appointmentId, status) {
  if (!APPOINTMENT_STATUSES.includes(status)) throw new Error('Invalid appointment status');
  return sequelize.transaction(async (transaction) => {
    const appointment = await models.Appointment.findByPk(appointmentId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!appointment) throw new Error('Appointment not found');
    if (!isAdminAppointmentTransitionAllowed(appointment.status, status)) {
      throw new Error('Invalid appointment status transition');
    }
    await appointment.update({ status }, { transaction });

    const doctor = await models.DoctorProfile.findByPk(appointment.doctorProfileId, {
      include: [{ model: models.User, as: 'user', attributes: ['id'] }],
      transaction,
    });
    await notifyAppointmentStatus(
      models,
      appointment,
      status,
      [appointment.patientId, doctor.user.id],
      transaction,
    );
    if (status === 'confirmed') {
      await syncAppointmentReminders(models, appointment, doctor.user.id, transaction);
    } else {
      await cancelUnsentAppointmentReminders(models, appointment.id, transaction);
    }
    return { id: appointment.id, status: appointment.status };
  });
}

export async function getAdminSettings(models) {
  const [commission, branding] = await Promise.all([
    models.AppSetting.findOne({ where: { key: COMMISSION_SETTING } }),
    models.AppSetting.findOne({ where: { key: BRANDING_SETTING } }),
  ]);
  return {
    commissionRate: settingRate(commission),
    branding: normalizeBranding(branding),
  };
}

export async function getPublicBranding(models) {
  const setting = await models.AppSetting.findOne({ where: { key: BRANDING_SETTING } });
  return normalizeBranding(setting);
}

export async function updateCommissionRate(models, rate) {
  const setting = await models.AppSetting.findOne({ where: { key: COMMISSION_SETTING } });
  const values = {
    value: { rate },
    description: 'Platform commission percentage applied to future appointment bookings.',
  };
  if (setting) await setting.update(values);
  else await models.AppSetting.create({ key: COMMISSION_SETTING, ...values });
  return { commissionRate: rate };
}

export async function updateBranding(models, brandName, logoUrl) {
  const setting = await models.AppSetting.findOne({ where: { key: BRANDING_SETTING } });
  const previousLogoUrl = setting?.value?.logoUrl || null;
  const branding = {
    label: brandName?.trim() || setting?.value?.label || DEFAULT_BRANDING.brandName,
    logoUrl: logoUrl || previousLogoUrl,
  };
  if (setting) await setting.update({ value: branding });
  else {
    await models.AppSetting.create({
      key: BRANDING_SETTING,
      value: branding,
      description: 'Public application name and logo.',
    });
  }
  return { branding: normalizeBranding({ value: branding }), previousLogoUrl };
}
