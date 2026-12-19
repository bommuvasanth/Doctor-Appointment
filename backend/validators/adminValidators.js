const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled', 'rejected', 'no_show'];

export function validateDoctorReview(data) {
  const errors = [];
  if (!['approved', 'rejected'].includes(data.status)) {
    errors.push('Status must be approved or rejected');
  }
  if (data.status === 'rejected' &&
      (typeof data.rejectionReason !== 'string' || data.rejectionReason.trim().length < 3 || data.rejectionReason.length > 1000)) {
    errors.push('A rejection reason between 3 and 1000 characters is required');
  }
  if (data.rejectionReason !== undefined && data.rejectionReason.length > 1000) {
    errors.push('Rejection reason must be 1000 characters or fewer');
  }
  return { isValid: errors.length === 0, errors };
}

export function validateUserStatus(data) {
  const errors = [];
  if (typeof data.isActive !== 'boolean') errors.push('isActive must be a boolean');
  return { isValid: errors.length === 0, errors };
}

export function validateCommissionRate(data) {
  const rate = typeof data.rate === 'number' ? data.rate : Number(data.rate);
  const errors = [];
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
    errors.push('Commission rate must be a number between 0 and 100');
  }
  return { isValid: errors.length === 0, errors, rate };
}

export function validateAdminAppointmentStatus(data) {
  const errors = [];
  if (!APPOINTMENT_STATUSES.includes(data.status)) {
    errors.push(`Status must be one of: ${APPOINTMENT_STATUSES.join(', ')}`);
  }
  return { isValid: errors.length === 0, errors };
}

export function validateBranding(data, hasLogo) {
  const errors = [];
  if (data.brandName !== undefined &&
      (typeof data.brandName !== 'string' || data.brandName.trim().length < 2 || data.brandName.length > 100)) {
    errors.push('Brand name must be between 2 and 100 characters');
  }
  if (!hasLogo && (typeof data.brandName !== 'string' || !data.brandName.trim())) {
    errors.push('Provide a brand name or upload a logo');
  }
  return { isValid: errors.length === 0, errors };
}
