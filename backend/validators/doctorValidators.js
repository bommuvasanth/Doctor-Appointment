/**
 * Doctor Module Validators
 * Validates input for doctor-related operations
 */

import { getTodayInAppointmentTimeZone } from '../utils/appointmentTime.js';

/**
 * Validate profile update data
 * @param {Object} data - Profile data
 * @returns {Object} - { isValid: boolean, errors: Array }
 */
export function validateProfileUpdate(data) {
  const errors = [];

  if (data.specialty !== undefined) {
    if (typeof data.specialty !== 'string' || data.specialty.trim().length < 2) {
      errors.push('Specialty must be at least 2 characters long');
    }
    if (data.specialty && data.specialty.length > 120) {
      errors.push('Specialty must not exceed 120 characters');
    }
  }

  if (data.qualification !== undefined && data.qualification !== null) {
    if (typeof data.qualification !== 'string' || data.qualification.trim().length === 0) {
      errors.push('Qualification must be a non-empty string if provided');
    }
    if (data.qualification && data.qualification.length > 255) {
      errors.push('Qualification must not exceed 255 characters');
    }
  }

  if (data.experience !== undefined && data.experience !== null) {
    const experience = Number(data.experience);
    if (isNaN(experience) || experience < 0 || experience > 100) {
      errors.push('Experience must be a number between 0 and 100');
    }
  }

  if (data.biography !== undefined && data.biography !== null) {
    if (typeof data.biography !== 'string') {
      errors.push('Biography must be a string');
    }
  }

  if (data.consultationFee !== undefined && data.consultationFee !== null) {
    const fee = Number(data.consultationFee);
    if (isNaN(fee) || fee < 0) {
      errors.push('Consultation fee must be a positive number');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate certificate upload data
 * @param {Object} data - Certificate data
 * @returns {Object} - { isValid: boolean, errors: Array }
 */
export function validateCertificateUpload(data) {
  const errors = [];

  if (!data.certificateName || typeof data.certificateName !== 'string' || data.certificateName.trim().length < 2) {
    errors.push('Certificate name must be at least 2 characters long');
  }

  if (data.certificateName && data.certificateName.length > 160) {
    errors.push('Certificate name must not exceed 160 characters');
  }

  if (data.certificateNumber !== undefined && data.certificateNumber !== null) {
    if (typeof data.certificateNumber !== 'string' || data.certificateNumber.trim().length === 0) {
      errors.push('Certificate number must be a non-empty string if provided');
    }
    if (data.certificateNumber && data.certificateNumber.length > 120) {
      errors.push('Certificate number must not exceed 120 characters');
    }
  }

  if (data.issuingAuthority !== undefined && data.issuingAuthority !== null) {
    if (typeof data.issuingAuthority !== 'string' || data.issuingAuthority.trim().length === 0) {
      errors.push('Issuing authority must be a non-empty string if provided');
    }
    if (data.issuingAuthority && data.issuingAuthority.length > 160) {
      errors.push('Issuing authority must not exceed 160 characters');
    }
  }

  if (data.issuedOn !== undefined && data.issuedOn !== null) {
    if (!isValidDate(data.issuedOn)) {
      errors.push('Issued on date must be a valid date in YYYY-MM-DD format');
    }
  }

  if (data.expiresOn !== undefined && data.expiresOn !== null) {
    if (!isValidDate(data.expiresOn)) {
      errors.push('Expires on date must be a valid date in YYYY-MM-DD format');
    }
    if (data.issuedOn && data.expiresOn && data.expiresOn < data.issuedOn) {
      errors.push('Expiry date must not be before issue date');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate availability slot creation
 * @param {Object} data - Slot data
 * @returns {Object} - { isValid: boolean, errors: Array }
 */
export function validateAvailabilitySlot(data) {
  const errors = [];

  // Validate slot date
  if (!data.slotDate) {
    errors.push('Slot date is required');
  } else if (!isValidDate(data.slotDate)) {
    errors.push('Slot date must be a valid date in YYYY-MM-DD format');
  } else {
    // Check if date is in the past
    const today = getTodayInAppointmentTimeZone();
    if (data.slotDate < today) {
      errors.push('Slot date cannot be in the past');
    }
  }

  // Validate start time
  if (!data.startTime) {
    errors.push('Start time is required');
  } else if (!isValidTime(data.startTime)) {
    errors.push('Start time must be in HH:MM format');
  }

  // Validate end time
  if (!data.endTime) {
    errors.push('End time is required');
  } else if (!isValidTime(data.endTime)) {
    errors.push('End time must be in HH:MM format');
  }

  // Validate end time is after start time
  if (data.startTime && data.endTime && isValidTime(data.startTime) && isValidTime(data.endTime)) {
    if (data.endTime <= data.startTime) {
      errors.push('End time must be after start time');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate prescription data
 * @param {Object} data - Prescription data
 * @returns {Object} - { isValid: boolean, errors: Array }
 */
export function validatePrescription(data) {
  const errors = [];

  // Validate medications
  if (!data.medications || !Array.isArray(data.medications)) {
    errors.push('Medications must be an array');
  } else if (data.medications.length === 0) {
    errors.push('At least one medication is required');
  } else {
    // Validate each medication
    data.medications.forEach((med, index) => {
      if (!med.name || typeof med.name !== 'string' || med.name.trim().length === 0) {
        errors.push(`Medication ${index + 1}: Name is required`);
      }
      if (!med.dosage || typeof med.dosage !== 'string' || med.dosage.trim().length === 0) {
        errors.push(`Medication ${index + 1}: Dosage is required`);
      }
      if (med.frequency && typeof med.frequency !== 'string') {
        errors.push(`Medication ${index + 1}: Frequency must be a string`);
      }
      if (med.duration && typeof med.duration !== 'string') {
        errors.push(`Medication ${index + 1}: Duration must be a string`);
      }
    });
  }

  // Validate instructions (optional)
  if (data.instructions !== undefined && data.instructions !== null) {
    if (typeof data.instructions !== 'string') {
      errors.push('Instructions must be a string');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

export function validateAppointmentStatus(data) {
  const allowedStatuses = ['confirmed', 'rejected', 'completed', 'no_show'];
  const errors = [];
  if (!allowedStatuses.includes(data.status)) {
    errors.push(`Status must be one of: ${allowedStatuses.join(', ')}`);
  }
  return { isValid: errors.length === 0, errors };
}

/**
 * Validate date format (YYYY-MM-DD)
 * @param {string} dateString - Date string
 * @returns {boolean} - True if valid
 */
function isValidDate(dateString) {
  if (typeof dateString !== 'string') {
    return false;
  }
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(dateString)) {
    return false;
  }
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date.getTime());
}

/**
 * Validate time format (HH:MM)
 * @param {string} timeString - Time string
 * @returns {boolean} - True if valid
 */
function isValidTime(timeString) {
  if (typeof timeString !== 'string') {
    return false;
  }
  const regex = /^([01]\d|2[0-3]):([0-5]\d)$/;
  return regex.test(timeString);
}
