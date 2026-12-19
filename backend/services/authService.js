/**
 * Authentication Service
 * Handles all authentication business logic and database operations
 */

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { normalizeEmail } from '../validators/authValidators.js';

function isEmailUniqueConstraintError(error) {
  const constraint = error?.original?.constraint || error?.parent?.constraint;
  return error?.name === 'SequelizeUniqueConstraintError' && (
    error.fields?.email !== undefined ||
    error.errors?.some((validationError) => validationError.path === 'email') ||
    constraint === 'users_email_unique_idx'
  );
}

/**
 * Hash a plain text password
 * @param {string} password - Plain text password
 * @returns {Promise<string>} - Hashed password
 */
export async function hashPassword(password) {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
}

/**
 * Verify a password against a hash
 * @param {string} password - Plain text password
 * @param {string} hash - Hashed password
 * @returns {Promise<boolean>} - True if password matches
 */
export async function verifyPassword(password, hash) {
  return await bcrypt.compare(password, hash);
}

/**
 * Generate a JWT token for a user
 * @param {Object} user - User object with id, email, and role
 * @returns {string} - Signed JWT token
 */
export function generateToken(user) {
  const jwtSecret = process.env.JWT_SECRET;
  const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '1d';

  if (!jwtSecret) {
    throw new Error('JWT_SECRET is not configured');
  }

  const payload = {
    id: user.id,
    email: user.email,
    role: user.role,
  };

  return jwt.sign(payload, jwtSecret, { expiresIn: jwtExpiresIn });
}

/**
 * Verify and decode a JWT token
 * @param {string} token - JWT token
 * @returns {Object} - Decoded token payload
 * @throws {Error} - If token is invalid or expired
 */
export function verifyToken(token) {
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new Error('JWT_SECRET is not configured');
  }

  try {
    return jwt.verify(token, jwtSecret);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new Error('Token has expired');
    } else if (error.name === 'JsonWebTokenError') {
      throw new Error('Invalid token');
    }
    throw error;
  }
}

/**
 * Register a new patient
 * @param {Object} models - Sequelize models
 * @param {Object} data - Patient registration data
 * @returns {Promise<Object>} - Created user object without password
 */
export async function registerPatient(models, data) {
  const { User } = models;

  // Normalize email
  const email = normalizeEmail(data.email);

  // Check if user already exists
  const existingUser = await User.findOne({ where: { email } });
  if (existingUser) {
    throw new Error('Email is already registered');
  }

  // Hash password
  const passwordHash = await hashPassword(data.password);

  // Create user with patient role (role is set server-side, never from request)
  let user;
  try {
    user = await User.create({
      fullName: data.name.trim(),
      email,
      phone: data.phone.trim(),
      passwordHash,
      role: 'patient', // Always set server-side
      isActive: true,
    });
  } catch (error) {
    if (isEmailUniqueConstraintError(error)) {
      throw new Error('Email is already registered');
    }
    throw error;
  }

  // Return user without password
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

/**
 * Register a new doctor
 * @param {Object} models - Sequelize models
 * @param {Object} sequelize - Sequelize instance for transactions
 * @param {Object} data - Doctor registration data
 * @returns {Promise<Object>} - Created user and doctor profile
 */
export async function registerDoctor(models, sequelize, data) {
  const { User, DoctorProfile, DoctorCertificate } = models;

  // Normalize email
  const email = normalizeEmail(data.email);

  // Check if user already exists
  const existingUser = await User.findOne({ where: { email } });
  if (existingUser) {
    throw new Error('Email is already registered');
  }

  // Hash password
  const passwordHash = await hashPassword(data.password);

  // Use transaction to ensure both User and DoctorProfile are created together
  const transaction = await sequelize.transaction();

  try {
    // Create user with doctor role
    const user = await User.create(
      {
        fullName: data.name.trim(),
        email,
        phone: data.phone.trim(),
        passwordHash,
        role: 'doctor', // Always set server-side
        isActive: true,
      },
      { transaction }
    );

    // Create doctor profile
    const doctorProfile = await DoctorProfile.create(
      {
        userId: user.id,
        specialty: data.specialization.trim(),
        qualification: data.qualification.trim(),
        experience: Number(data.experience),
        biography: data.bio ? data.bio.trim() : null,
        profileImageUrl: data.profileImageUrl || null,
        consultationFee: Number(data.consultationFee),
        adminCommissionRate: 0, // Default commission rate
      },
      { transaction }
    );

    if (data.certificateFile) {
      await DoctorCertificate.create({
        doctorProfileId: doctorProfile.id,
        certificateName: data.certificateName,
        documentUrl: `/uploads/certificates/${data.certificateFile.filename}`,
        verificationStatus: 'pending',
      }, { transaction });
    }

    // Commit transaction
    await transaction.commit();

    // Return user and profile data without password
    return {
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
      doctorProfile: {
        id: doctorProfile.id,
        specialty: doctorProfile.specialty,
        biography: doctorProfile.biography,
        profileImageUrl: doctorProfile.profileImageUrl,
        consultationFee: doctorProfile.consultationFee,
        createdAt: doctorProfile.createdAt,
      },
    };
  } catch (error) {
    // Rollback transaction on error
    await transaction.rollback();
    if (isEmailUniqueConstraintError(error)) {
      throw new Error('Email is already registered');
    }
    throw error;
  }
}

/**
 * Authenticate a user and generate token
 * @param {Object} models - Sequelize models
 * @param {string} email - User email
 * @param {string} password - User password
 * @returns {Promise<Object>} - User object and JWT token
 */
export async function authenticateUser(models, email, password) {
  const { User, DoctorProfile } = models;

  // Normalize email
  const normalizedEmail = normalizeEmail(email);

  // Find user by email
  const user = await User.findOne({ where: { email: normalizedEmail } });

  // Generic error message for security
  const invalidCredentialsError = new Error('Invalid email or password');

  if (!user) {
    throw invalidCredentialsError;
  }

  // Verify password
  const isPasswordValid = await verifyPassword(password, user.passwordHash);
  if (!isPasswordValid) {
    throw invalidCredentialsError;
  }

  // Check if account is active
  if (!user.isActive) {
    throw new Error('Account is inactive');
  }

  // Load doctor profile if user is a doctor
  let doctorProfile = null;
  if (user.role === 'doctor') {
    doctorProfile = await DoctorProfile.findOne({ where: { userId: user.id } });
  }

  // Generate token
  const token = generateToken({
    id: user.id,
    email: user.email,
    role: user.role,
  });

  // Return user data without password
  const userData = {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
  };

  if (doctorProfile) {
    userData.doctorProfile = {
      id: doctorProfile.id,
      specialty: doctorProfile.specialty,
      biography: doctorProfile.biography,
      consultationFee: doctorProfile.consultationFee,
      approvalStatus: doctorProfile.approvalStatus,
      rejectionReason: doctorProfile.rejectionReason,
    };
  }

  return {
    user: userData,
    token,
  };
}

/**
 * Get user by ID with optional doctor profile
 * @param {Object} models - Sequelize models
 * @param {string} userId - User ID
 * @returns {Promise<Object>} - User object without password
 */
export async function getUserById(models, userId) {
  const { User, DoctorProfile } = models;

  const user = await User.findByPk(userId);

  if (!user) {
    throw new Error('User not found');
  }

  // Load doctor profile if user is a doctor
  let doctorProfile = null;
  if (user.role === 'doctor') {
    doctorProfile = await DoctorProfile.findOne({ where: { userId: user.id } });
  }

  // Return user data without password
  const userData = {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  if (doctorProfile) {
    userData.doctorProfile = {
      id: doctorProfile.id,
      specialty: doctorProfile.specialty,
      biography: doctorProfile.biography,
      consultationFee: doctorProfile.consultationFee,
      adminCommissionRate: doctorProfile.adminCommissionRate,
      approvalStatus: doctorProfile.approvalStatus,
      rejectionReason: doctorProfile.rejectionReason,
      createdAt: doctorProfile.createdAt,
      updatedAt: doctorProfile.updatedAt,
    };
  }

  return userData;
}

/**
 * Validate security configuration at startup
 * @throws {Error} - If required configuration is missing
 */
export function validateSecurityConfig() {
  if (!process.env.JWT_SECRET) {
    throw new Error('SECURITY ERROR: JWT_SECRET environment variable is required. Never use a default secret in production.');
  }

  if (process.env.JWT_SECRET.length < 32) {
    throw new Error('SECURITY ERROR: JWT_SECRET must be at least 32 characters long.');
  }
}
