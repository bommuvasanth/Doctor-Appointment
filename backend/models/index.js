import defineAppSetting from './AppSetting.js';
import defineAppointment from './Appointment.js';
import defineAppointmentReminder from './AppointmentReminder.js';
import defineAvailabilitySlot from './AvailabilitySlot.js';
import defineDoctorCertificate from './DoctorCertificate.js';
import defineDoctorProfile from './DoctorProfile.js';
import defineNotification from './Notification.js';
import definePrescription from './Prescription.js';
import defineUser from './User.js';

export function initializeModels(sequelize) {
  const models = {
    User: defineUser(sequelize),
    DoctorProfile: defineDoctorProfile(sequelize),
    DoctorCertificate: defineDoctorCertificate(sequelize),
    AvailabilitySlot: defineAvailabilitySlot(sequelize),
    Appointment: defineAppointment(sequelize),
    AppointmentReminder: defineAppointmentReminder(sequelize),
    Prescription: definePrescription(sequelize),
    Notification: defineNotification(sequelize),
    AppSetting: defineAppSetting(sequelize),
  };

  models.User.hasOne(models.DoctorProfile, {
    as: 'doctorProfile',
    foreignKey: 'userId',
  });
  models.DoctorProfile.belongsTo(models.User, {
    as: 'user',
    foreignKey: 'userId',
  });

  models.DoctorProfile.hasMany(models.DoctorCertificate, {
    as: 'certificates',
    foreignKey: 'doctorProfileId',
  });
  models.DoctorCertificate.belongsTo(models.DoctorProfile, {
    as: 'doctorProfile',
    foreignKey: 'doctorProfileId',
  });

  models.DoctorProfile.hasMany(models.AvailabilitySlot, {
    as: 'availabilitySlots',
    foreignKey: 'doctorProfileId',
  });
  models.AvailabilitySlot.belongsTo(models.DoctorProfile, {
    as: 'doctorProfile',
    foreignKey: 'doctorProfileId',
  });

  models.User.hasMany(models.Appointment, {
    as: 'patientAppointments',
    foreignKey: 'patientId',
  });
  models.Appointment.belongsTo(models.User, {
    as: 'patient',
    foreignKey: 'patientId',
  });

  models.DoctorProfile.hasMany(models.Appointment, {
    as: 'doctorAppointments',
    foreignKey: 'doctorProfileId',
  });
  models.Appointment.belongsTo(models.DoctorProfile, {
    as: 'doctorProfile',
    foreignKey: 'doctorProfileId',
  });

  models.AvailabilitySlot.hasMany(models.Appointment, {
    as: 'appointments',
    foreignKey: 'availabilitySlotId',
  });
  models.Appointment.belongsTo(models.AvailabilitySlot, {
    as: 'availabilitySlot',
    foreignKey: 'availabilitySlotId',
  });
  models.Appointment.hasMany(models.AppointmentReminder, {
    as: 'reminders',
    foreignKey: 'appointmentId',
  });
  models.AppointmentReminder.belongsTo(models.Appointment, {
    as: 'appointment',
    foreignKey: 'appointmentId',
  });
  models.User.hasMany(models.AppointmentReminder, {
    as: 'appointmentReminders',
    foreignKey: 'userId',
  });
  models.AppointmentReminder.belongsTo(models.User, {
    as: 'user',
    foreignKey: 'userId',
  });

  models.Appointment.hasOne(models.Prescription, {
    as: 'prescription',
    foreignKey: 'appointmentId',
  });
  models.Prescription.belongsTo(models.Appointment, {
    as: 'appointment',
    foreignKey: 'appointmentId',
  });

  models.User.hasMany(models.Notification, {
    as: 'notifications',
    foreignKey: 'userId',
  });
  models.Notification.belongsTo(models.User, {
    as: 'user',
    foreignKey: 'userId',
  });

  return models;
}

export default initializeModels;
