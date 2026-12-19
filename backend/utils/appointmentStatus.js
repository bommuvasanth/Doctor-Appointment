const DOCTOR_TRANSITIONS = {
  pending: ['confirmed', 'rejected'],
  confirmed: ['completed', 'no_show'],
};

const ADMIN_TRANSITIONS = {
  pending: ['confirmed', 'rejected', 'cancelled'],
  confirmed: ['completed', 'cancelled', 'no_show'],
};

export function isDoctorAppointmentTransitionAllowed(currentStatus, nextStatus) {
  return DOCTOR_TRANSITIONS[currentStatus]?.includes(nextStatus) || false;
}

export function isAdminAppointmentTransitionAllowed(currentStatus, nextStatus) {
  return ADMIN_TRANSITIONS[currentStatus]?.includes(nextStatus) || false;
}
