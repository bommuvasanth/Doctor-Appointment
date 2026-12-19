/**
 * Authentication Input Validators
 * Validates and sanitizes authentication-related request inputs
 */

/**
 * Validates email format
 * @param {string} email - Email to validate
 * @returns {boolean} - True if valid
 */
export function isValidEmail(email) {
  if (!email || typeof email !== 'string') {
    return false;
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length >= 3 && email.length <= 254;
}

/**
 * Validates password strength
 * Requirements:
 * - Minimum 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one number
 * - At least one special character
 * @param {string} password - Password to validate
 * @returns {Object} - { isValid: boolean, error: string }
 */
export function validatePassword(password) {
  if (!password || typeof password !== 'string') {
    return { isValid: false, error: 'Password is required' };
  }

  if (password.length < 8) {
    return { isValid: false, error: 'Password must be at least 8 characters long' };
  }

  if (password.length > 128) {
    return { isValid: false, error: 'Password must not exceed 128 characters' };
  }

  if (!/[A-Z]/.test(password)) {
    return { isValid: false, error: 'Password must contain at least one uppercase letter' };
  }

  if (!/[a-z]/.test(password)) {
    return { isValid: false, error: 'Password must contain at least one lowercase letter' };
  }

  if (!/\d/.test(password)) {
    return { isValid: false, error: 'Password must contain at least one number' };
  }

  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    return { isValid: false, error: 'Password must contain at least one special character' };
  }

  return { isValid: true };
}

/**
 * Validates patient registration input
 * @param {Object} data - Request body
 * @returns {Object} - { isValid: boolean, errors: Array }
 */
export function validatePatientRegistration(data) {
  const errors = [];

  // Validate name
  if (!data.name || typeof data.name !== 'string' || data.name.trim().length < 2) {
    errors.push('Name must be at least 2 characters long');
  }

  if (data.name && data.name.length > 160) {
    errors.push('Name must not exceed 160 characters');
  }

  // Validate email
  if (!isValidEmail(data.email)) {
    errors.push('Valid email is required');
  }

  // Validate phone
  if (!data.phone || typeof data.phone !== 'string' || data.phone.trim().length < 10) {
    errors.push('Valid phone number is required (minimum 10 characters)');
  }

  if (data.phone && data.phone.length > 32) {
    errors.push('Phone number must not exceed 32 characters');
  }

  // Validate password
  const passwordValidation = validatePassword(data.password);
  if (!passwordValidation.isValid) {
    errors.push(passwordValidation.error);
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validates doctor registration input
 * @param {Object} data - Request body
 * @returns {Object} - { isValid: boolean, errors: Array }
 */
export function validateDoctorRegistration(data) {
  const errors = [];

  // Validate name
  if (!data.name || typeof data.name !== 'string' || data.name.trim().length < 2) {
    errors.push('Name must be at least 2 characters long');
  }

  if (data.name && data.name.length > 160) {
    errors.push('Name must not exceed 160 characters');
  }

  // Validate email
  if (!isValidEmail(data.email)) {
    errors.push('Valid email is required');
  }

  // Validate phone
  if (!data.phone || typeof data.phone !== 'string' || data.phone.trim().length < 10) {
    errors.push('Valid phone number is required (minimum 10 characters)');
  }

  if (data.phone && data.phone.length > 32) {
    errors.push('Phone number must not exceed 32 characters');
  }

  // Validate password
  const passwordValidation = validatePassword(data.password);
  if (!passwordValidation.isValid) {
    errors.push(passwordValidation.error);
  }

  // Validate specialization
  if (!data.specialization || typeof data.specialization !== 'string' || data.specialization.trim().length < 2) {
    errors.push('Specialization must be at least 2 characters long');
  }

  if (data.specialization && data.specialization.length > 120) {
    errors.push('Specialization must not exceed 120 characters');
  }

  // Validate qualification
  if (!data.qualification || typeof data.qualification !== 'string' || data.qualification.trim().length < 2) {
    errors.push('Qualification is required');
  }

  // Validate experience
  if (data.experience === undefined || data.experience === null) {
    errors.push('Experience is required');
  } else {
    const experience = Number(data.experience);
    if (isNaN(experience) || experience < 0 || experience > 100) {
      errors.push('Experience must be a number between 0 and 100');
    }
  }

  // Validate consultation fee
  if (data.consultationFee === undefined || data.consultationFee === null) {
    errors.push('Consultation fee is required');
  } else {
    const fee = Number(data.consultationFee);
    if (isNaN(fee) || fee < 0) {
      errors.push('Consultation fee must be a positive number');
    }
  }

  // Validate bio (optional but if provided must not be empty)
  if (data.bio !== undefined && data.bio !== null) {
    if (typeof data.bio !== 'string' || data.bio.trim().length === 0) {
      errors.push('Bio must be a non-empty string if provided');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validates login input
 * @param {Object} data - Request body
 * @returns {Object} - { isValid: boolean, errors: Array }
 */
export function validateLogin(data) {
  const errors = [];

  // Validate email
  if (!isValidEmail(data.email)) {
    errors.push('Valid email is required');
  }

  // Validate password
  if (!data.password || typeof data.password !== 'string' || data.password.length === 0) {
    errors.push('Password is required');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Normalizes email to lowercase and trims whitespace
 * @param {string} email - Email to normalize
 * @returns {string} - Normalized email
 */
export function normalizeEmail(email) {
  if (!email || typeof email !== 'string') {
    return '';
  }
  return email.trim().toLowerCase();
}
