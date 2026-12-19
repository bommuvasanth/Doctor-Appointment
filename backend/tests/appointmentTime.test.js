import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAppointmentStartTimestamp,
  getTodayInAppointmentTimeZone,
  isChangeWindowOpen,
  isFutureAppointment,
} from '../utils/appointmentTime.js';

test('appointment times use India-local wall clock values for slot and change-window checks', () => {
  const now = Date.UTC(2026, 11, 18, 4, 30);

  assert.equal(getAppointmentStartTimestamp('2026-12-18', '10:00'), now);
  assert.equal(isFutureAppointment('2026-12-18', '10:00', now), false);
  assert.equal(isFutureAppointment('2026-12-18', '10:01', now), true);
  assert.equal(isChangeWindowOpen('2026-12-19', '10:00', now), true);
  assert.equal(isChangeWindowOpen('2026-12-19', '09:59', now), false);
  assert.equal(
    getTodayInAppointmentTimeZone(Date.UTC(2026, 11, 18, 20, 0)),
    '2026-12-19',
  );
});
