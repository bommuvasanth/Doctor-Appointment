export function validatePatientProfile(data) {
  const errors = [];
  if (typeof data.fullName !== 'string' || data.fullName.trim().length < 2 || data.fullName.length > 160) {
    errors.push('Full name must be between 2 and 160 characters');
  }
  if (typeof data.phone !== 'string' || data.phone.trim().length < 10 || data.phone.length > 32) {
    errors.push('Phone number must be between 10 and 32 characters');
  }
  return { isValid: errors.length === 0, errors };
}

export function validateAppointmentBooking(data) {
  const errors = [];
  if (!data.availabilitySlotId || typeof data.availabilitySlotId !== 'string' && typeof data.availabilitySlotId !== 'number') {
    errors.push('Availability slot is required');
  }
  if (data.patientNotes !== undefined && (typeof data.patientNotes !== 'string' || data.patientNotes.length > 2000)) {
    errors.push('Patient notes must be 2000 characters or fewer');
  }
  return { isValid: errors.length === 0, errors };
}

export function validateAppointmentReschedule(data) {
  const errors = [];
  if (!data.availabilitySlotId || typeof data.availabilitySlotId !== 'string' && typeof data.availabilitySlotId !== 'number') {
    errors.push('Availability slot is required');
  }
  if (data.confirmed !== true) {
    errors.push('Patient confirmation is required to reschedule');
  }
  return { isValid: errors.length === 0, errors };
}
