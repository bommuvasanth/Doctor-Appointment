import test from 'node:test';
import assert from 'node:assert/strict';
import { Op } from 'sequelize';
import { getAppointmentStartTimestamp } from '../utils/appointmentTime.js';
import {
  cancelUnsentAppointmentReminders,
  deliverDueAppointmentReminders,
  notifyAppointmentStatus,
  syncAppointmentReminders,
} from '../services/notificationService.js';

const DAY = 24 * 60 * 60 * 1000;
const INDIA_OFFSET = 5.5 * 60 * 60 * 1000;

function localAppointmentTime(timestamp) {
  const indiaTime = new Date(timestamp + INDIA_OFFSET).toISOString();
  return {
    scheduledDate: indiaTime.slice(0, 10),
    startTime: indiaTime.slice(11, 19),
  };
}

function createFakeModels(appointment) {
  const reminders = [];
  const notifications = new Map();
  const reminderKey = (values) => [
    values.appointmentId,
    values.userId,
    values.reminderType,
    new Date(values.scheduledAt).getTime(),
  ].join(':');

  const models = {
    AppointmentReminder: {
      async update(values, { where }) {
        let changed = 0;
        for (const reminder of reminders) {
          if (
            reminder.appointmentId === where.appointmentId &&
            reminder.deliveredAt === where.deliveredAt &&
            reminder.cancelledAt === where.cancelledAt
          ) {
            Object.assign(reminder, values);
            changed += 1;
          }
        }
        return [changed];
      },
      async findOrCreate({ where, defaults }) {
        const key = reminderKey(where);
        const existing = reminders.find((reminder) => reminder.key === key);
        if (existing) return [existing, false];
        const record = {
          ...defaults,
          key: reminderKey(defaults),
          deliveredAt: null,
          cancelledAt: null,
          appointment,
          async update(values) {
            Object.assign(this, values);
          },
        };
        reminders.push(record);
        return [record, true];
      },
      async findAll({ where }) {
        return reminders.filter((reminder) => (
          new Date(reminder.scheduledAt) <= where.scheduledAt[Op.lte] &&
          reminder.deliveredAt === where.deliveredAt &&
          reminder.cancelledAt === where.cancelledAt
        ));
      },
    },
    Notification: {
      async findOrCreate({ where, defaults }) {
        const existing = notifications.get(where.dedupeKey);
        if (existing) return [existing, false];
        const record = { ...defaults };
        notifications.set(where.dedupeKey, record);
        return [record, true];
      },
    },
  };

  return { models, reminders, notifications };
}

function fakeSequelize() {
  return {
    transaction: (callback) => callback({ LOCK: { UPDATE: 'UPDATE' } }),
  };
}

test('confirmed appointments get reminders and rescheduling refreshes undelivered entries', async () => {
  const start = Date.UTC(2027, 0, 10, 6, 30);
  const appointment = {
    id: 'appointment-1',
    patientId: 'patient-1',
    status: 'confirmed',
    ...localAppointmentTime(start),
  };
  const { models, reminders } = createFakeModels(appointment);
  const now = new Date(start - 3 * DAY);

  const count = await syncAppointmentReminders(models, appointment, 'doctor-1', undefined, now);
  assert.equal(count, 6);
  assert.equal(reminders.length, 6);
  assert.equal(reminders.every((reminder) => reminder.scheduledAt > now), true);

  const rescheduledStart = start + DAY;
  Object.assign(appointment, localAppointmentTime(rescheduledStart));
  const rescheduledCount = await syncAppointmentReminders(models, appointment, 'doctor-1', undefined, now);
  assert.equal(rescheduledCount, 6);
  const activeReminders = reminders.filter((reminder) => !reminder.cancelledAt && !reminder.deliveredAt);
  assert.equal(activeReminders.length, 6);
  assert.ok(activeReminders.every((reminder) => (
    reminder.scheduledAt >= new Date(start) && reminder.scheduledAt < new Date(rescheduledStart)
  )));

  await cancelUnsentAppointmentReminders(models, appointment.id, undefined, now);
  assert.equal(reminders.every((reminder) => reminder.cancelledAt === now), true);
});

test('due reminders notify both participants once and preserve unread notifications', async () => {
  const start = Date.UTC(2027, 0, 10, 6, 30);
  const appointment = {
    id: 'appointment-2',
    patientId: 'patient-2',
    status: 'confirmed',
    ...localAppointmentTime(start),
    patient: { id: 'patient-2', fullName: 'Patient Example' },
    doctorProfile: { userId: 'doctor-2', user: { id: 'doctor-2', fullName: 'Doctor Example' } },
  };
  const { models, reminders, notifications } = createFakeModels(appointment);
  const now = new Date(start - DAY);
  const scheduledAt = new Date(start - DAY);
  for (const userId of ['patient-2', 'doctor-2']) {
    const appointmentStart = getAppointmentStartTimestamp(appointment.scheduledDate, appointment.startTime);
    const due = new Date(appointmentStart - DAY);
    reminders.push({
      appointmentId: appointment.id,
      userId,
      reminderType: 'one_day',
      scheduledAt,
      deliveredAt: null,
      cancelledAt: null,
      appointment,
      async update(values) {
        Object.assign(this, values);
      },
    });
    assert.equal(due.getTime(), now.getTime());
  }

  assert.equal(await deliverDueAppointmentReminders(models, fakeSequelize(), now), 2);
  assert.equal(await deliverDueAppointmentReminders(models, fakeSequelize(), now), 0);
  assert.equal(notifications.size, 2);
  assert.equal([...notifications.values()].every((item) => item.type === 'appointment_reminder'), true);
  assert.equal([...notifications.values()].every((item) => item.data.reminderType === 'one_day'), true);
});

test('appointment confirmation and completion notices are deduplicated per participant', async () => {
  const appointment = {
    id: 'appointment-3',
    scheduledDate: '2027-01-10',
    startTime: '12:00:00',
  };
  const { models, notifications } = createFakeModels(appointment);

  await notifyAppointmentStatus(models, appointment, 'confirmed', ['patient-3', 'doctor-3']);
  await notifyAppointmentStatus(models, appointment, 'confirmed', ['patient-3', 'doctor-3']);
  await notifyAppointmentStatus(models, appointment, 'completed', ['patient-3', 'doctor-3']);

  assert.equal(notifications.size, 4);
  assert.equal([...notifications.values()].filter((item) => item.type === 'appointment_confirmed').length, 2);
  assert.equal([...notifications.values()].filter((item) => item.type === 'appointment_completed').length, 2);
});
