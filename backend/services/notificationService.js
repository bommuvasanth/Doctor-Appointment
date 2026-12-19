import { Op } from 'sequelize';
import { getAppointmentStartTimestamp } from '../utils/appointmentTime.js';

const MINUTE_IN_MILLISECONDS = 60 * 1000;
const REMINDER_SCHEDULE = [
  { type: 'one_day', minutes: 24 * 60, label: '1 day' },
  { type: 'one_hour', minutes: 60, label: '1 hour' },
  { type: 'fifteen_minutes', minutes: 15, label: '15 minutes' },
];
const REMINDER_BY_TYPE = Object.fromEntries(REMINDER_SCHEDULE.map((reminder) => [reminder.type, reminder]));

export async function createNotificationOnce(models, notification, transaction) {
  const options = transaction ? { transaction } : {};
  return models.Notification.findOrCreate({
    where: { dedupeKey: notification.dedupeKey },
    defaults: notification,
    ...options,
  });
}

export async function notifyAppointmentStatus(models, appointment, status, userIds, transaction) {
  const isConfirmed = status === 'confirmed';
  const isCompleted = status === 'completed';
  const type = isConfirmed
    ? 'appointment_confirmed'
    : isCompleted
      ? 'appointment_completed'
      : 'appointment_status_updated';
  const title = isConfirmed
    ? 'Appointment confirmed'
    : isCompleted
      ? 'Appointment completed'
      : 'Appointment status updated';
  const message = isConfirmed
    ? `Your appointment for ${appointment.scheduledDate} at ${String(appointment.startTime).slice(0, 5)} has been confirmed.`
    : isCompleted
      ? 'Your appointment has been marked as completed.'
      : `Your appointment status is now ${status.replace('_', ' ')}.`;

  for (const userId of [...new Set(userIds.filter(Boolean))]) {
    await createNotificationOnce(models, {
      userId,
      dedupeKey: `appointment-status:${appointment.id}:${status}:${userId}`,
      type,
      title,
      message,
      data: { appointmentId: appointment.id, status },
    }, transaction);
  }
}

export async function cancelUnsentAppointmentReminders(models, appointmentId, transaction, now = new Date()) {
  return models.AppointmentReminder.update(
    { cancelledAt: now },
    {
      where: {
        appointmentId,
        deliveredAt: null,
        cancelledAt: null,
      },
      transaction,
    },
  );
}

export async function syncAppointmentReminders(models, appointment, doctorUserId, transaction, now = new Date()) {
  await cancelUnsentAppointmentReminders(models, appointment.id, transaction, now);
  if (appointment.status !== 'confirmed' || !doctorUserId) return 0;

  const appointmentStart = getAppointmentStartTimestamp(appointment.scheduledDate, appointment.startTime);
  if (!Number.isFinite(appointmentStart) || appointmentStart <= now.getTime()) return 0;

  const recipients = [...new Set([appointment.patientId, doctorUserId])];
  const reminders = REMINDER_SCHEDULE.flatMap((schedule) => {
    const scheduledAt = new Date(appointmentStart - schedule.minutes * MINUTE_IN_MILLISECONDS);
    if (scheduledAt <= now) return [];
    return recipients.map((userId) => ({
      appointmentId: appointment.id,
      userId,
      reminderType: schedule.type,
      scheduledAt,
    }));
  });

  for (const reminder of reminders) {
    const [existing, created] = await models.AppointmentReminder.findOrCreate({
      where: {
        appointmentId: reminder.appointmentId,
        userId: reminder.userId,
        reminderType: reminder.reminderType,
        scheduledAt: reminder.scheduledAt,
      },
      defaults: reminder,
      transaction,
    });
    if (!created && existing.cancelledAt) {
      await existing.update({ cancelledAt: null, deliveredAt: null }, { transaction });
    }
  }
  return reminders.length;
}

export async function deliverDueAppointmentReminders(models, sequelize, now = new Date()) {
  return sequelize.transaction(async (transaction) => {
    const reminders = await models.AppointmentReminder.findAll({
      where: {
        scheduledAt: { [Op.lte]: now },
        deliveredAt: null,
        cancelledAt: null,
      },
      include: [{
        model: models.Appointment,
        as: 'appointment',
        required: true,
        include: [
          { model: models.User, as: 'patient', attributes: ['id', 'fullName'] },
          {
            model: models.DoctorProfile,
            as: 'doctorProfile',
            attributes: ['userId'],
            include: [{ model: models.User, as: 'user', attributes: ['id', 'fullName'] }],
          },
        ],
      }],
      order: [['scheduledAt', 'ASC']],
      limit: 100,
      transaction,
      lock: {
        level: transaction.LOCK.UPDATE,
        of: models.AppointmentReminder,
      },
      skipLocked: true,
    });

    let delivered = 0;
    for (const reminder of reminders) {
      const appointment = reminder.appointment;
      const schedule = REMINDER_BY_TYPE[reminder.reminderType];
      const appointmentStart = getAppointmentStartTimestamp(appointment.scheduledDate, appointment.startTime);
      const expectedDeliveryTime = appointmentStart - (schedule?.minutes || 0) * MINUTE_IN_MILLISECONDS;
      const minutesUntilAppointment = (appointmentStart - now.getTime()) / MINUTE_IN_MILLISECONDS;
      const isCurrentReminderWindow = schedule && (
        (schedule.type === 'one_day' && minutesUntilAppointment > 60 && minutesUntilAppointment <= 24 * 60) ||
        (schedule.type === 'one_hour' && minutesUntilAppointment > 15 && minutesUntilAppointment <= 60) ||
        (schedule.type === 'fifteen_minutes' && minutesUntilAppointment > 0 && minutesUntilAppointment <= 15)
      );
      if (
        appointment.status !== 'confirmed' ||
        !schedule ||
        !isCurrentReminderWindow ||
        !Number.isFinite(appointmentStart) ||
        appointmentStart <= now.getTime() ||
        new Date(reminder.scheduledAt).getTime() !== expectedDeliveryTime
      ) {
        await reminder.update({ cancelledAt: now }, { transaction });
        continue;
      }

      const doctor = appointment.doctorProfile.user;
      const counterpart = reminder.userId === doctor.id
        ? appointment.patient.fullName
        : doctor.fullName;
      await createNotificationOnce(models, {
        userId: reminder.userId,
        dedupeKey: `appointment-reminder:${appointment.id}:${appointmentStart}:${reminder.reminderType}:${reminder.userId}`,
        type: 'appointment_reminder',
        title: `Appointment reminder: ${schedule.label}`,
        message: `Your appointment with ${counterpart} is scheduled for ${appointment.scheduledDate} at ${String(appointment.startTime).slice(0, 5)}.`,
        data: {
          appointmentId: appointment.id,
          scheduledDate: appointment.scheduledDate,
          startTime: appointment.startTime,
          reminderType: reminder.reminderType,
        },
      }, transaction);
      await reminder.update({ deliveredAt: now }, { transaction });
      delivered += 1;
    }

    return delivered;
  });
}

export function startAppointmentReminderScheduler(models, sequelize, intervalMilliseconds = 60 * 1000) {
  let running = false;
  const runCycle = async () => {
    if (running) return;
    running = true;
    try {
      await deliverDueAppointmentReminders(models, sequelize);
    } catch (error) {
      console.error('Appointment reminder cycle failed:', error);
    } finally {
      running = false;
    }
  };

  void runCycle();
  const timer = setInterval(runCycle, intervalMilliseconds);
  timer.unref?.();
  return () => clearInterval(timer);
}
