import { timeToSeconds } from './time.js';

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const APPOINTMENT_TIME_ZONE_OFFSET_MILLISECONDS = (5 * 60 + 30) * 60 * 1000;

export function getTodayInAppointmentTimeZone(now = Date.now()) {
  return new Date(now + APPOINTMENT_TIME_ZONE_OFFSET_MILLISECONDS).toISOString().slice(0, 10);
}

export function getAppointmentStartTimestamp(slotDate, startTime) {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(slotDate));
  const seconds = timeToSeconds(startTime);
  if (!dateMatch || seconds === null) return Number.NaN;

  const [, year, month, day] = dateMatch;
  const wallClockTimestamp = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Math.floor(seconds / 3600),
    Math.floor((seconds % 3600) / 60),
    seconds % 60,
  );
  const date = new Date(wallClockTimestamp);
  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) return Number.NaN;

  // Availability dates and times are stored as India-local wall-clock values.
  return wallClockTimestamp - APPOINTMENT_TIME_ZONE_OFFSET_MILLISECONDS;
}

export function isFutureAppointment(slotDate, startTime, now = Date.now()) {
  return getAppointmentStartTimestamp(slotDate, startTime) > now;
}

export function isAppointmentEnded(slotDate, endTime, now = Date.now()) {
  return getAppointmentStartTimestamp(slotDate, endTime) <= now;
}

export function isChangeWindowOpen(slotDate, startTime, now = Date.now()) {
  return getAppointmentStartTimestamp(slotDate, startTime) - now >= DAY_IN_MILLISECONDS;
}

/**
 * Returns true when the 24-hour hold placed at booking time has elapsed.
 * Rule: no cancel/reschedule within 24 hours of the booking being created.
 * @param {Date|string} bookedAt - when the appointment was created (createdAt)
 * @param {number} now - current timestamp in ms (injectable for testing)
 */
export function isBookingHoldExpired(bookedAt, now = Date.now()) {
  return now - new Date(bookedAt).getTime() >= DAY_IN_MILLISECONDS;
}