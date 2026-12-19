/**
 * Mock Auth Service
 * Implements authentication logic using in-memory mock data
 */

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { normalizeEmail } from '../validators/authValidators.js';
import * as mockDB from '../mocks/mockData.js';

/**
 * Hash a plain text password
 */
export async function hashPassword(password) {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
}

/**
 * Verify a password against a hash
 */
export async function verifyPassword(password, hash) {
  return await bcrypt.compare(password, hash);
}

/**
 * Generate a JWT token for a user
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
 * Register a new patient (Mock version)
 */
export async function registerPatientMock(data) {
  const email = normalizeEmail(data.email);

  // Check if user already exists
  const existingUser = mockDB.findOne('users', { email });
  if (existingUser) {
    throw new Error('Email is already registered');
  }

  // Hash password
  const password = await hashPassword(data.password);

  // Create user
  const user = mockDB.create('users', {
    email,
    password,
    role: 'patient',
    fullName: data.name.trim(),
    phone: data.phone.trim(),
    isActive: true,
  });

  // Create patient profile
  mockDB.create('patientProfiles', {
    userId: user.id,
    fullName: data.name.trim(),
    contactNumber: data.phone.trim(),
  });

  return {
    id: user.id,
    email: user.email,
    role: user.role,
  };
}

/**
 * Register a new doctor (Mock version)
 */
export async function registerDoctorMock(data) {
  const email = normalizeEmail(data.email);

  // Check if user already exists
  const existingUser = mockDB.findOne('users', { email });
  if (existingUser) {
    throw new Error('Email is already registered');
  }

  // Hash password
  const password = await hashPassword(data.password);

  // Create user
  const user = mockDB.create('users', {
    email,
    password,
    role: 'doctor',
    fullName: data.name.trim(),
    phone: data.phone.trim(),
    isActive: true,
  });

  // Create doctor profile
  const doctorProfile = mockDB.create('doctorProfiles', {
    userId: user.id,
    fullName: data.name.trim(),
    specialty: data.specialization.trim(),
    specialization: data.specialization.trim(),
    qualification: data.qualification.trim(),
    experience: Number(data.experience),
    contactNumber: data.phone.trim(),
    biography: data.bio ? data.bio.trim() : '',
    profileImageUrl: data.profileImageUrl || null,
    consultationFee: Number(data.consultationFee),
    adminCommissionRate: 0,
    approvalStatus: 'pending',
  });

  if (data.certificateFile) {
    mockDB.create('certificates', {
      doctorProfileId: doctorProfile.id,
      certificateName: data.certificateName,
      documentUrl: `/uploads/certificates/${data.certificateFile.filename}`,
      verificationStatus: 'pending',
    });
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    doctorProfile: {
      id: doctorProfile.id,
      fullName: doctorProfile.fullName,
      specialization: doctorProfile.specialization,
      profileImageUrl: doctorProfile.profileImageUrl,
      approvalStatus: doctorProfile.approvalStatus,
    },
  };
}

/**
 * Authenticate a user (Mock version)
 */
export async function authenticateUserMock(email, password) {
  const normalizedEmail = normalizeEmail(email);

  // Find user by email
  const user = mockDB.findOne('users', { email: normalizedEmail });

  const invalidCredentialsError = new Error('Invalid email or password');

  if (!user) {
    throw invalidCredentialsError;
  }

  if (user.isActive === false) {
    throw new Error('Account is inactive');
  }

  // Verify password
  const isPasswordValid = await verifyPassword(password, user.password);
  if (!isPasswordValid) {
    throw invalidCredentialsError;
  }

  // Load profile based on role
  let profile = null;
  if (user.role === 'doctor') {
    profile = mockDB.findOne('doctorProfiles', { userId: user.id });
  } else if (user.role === 'patient') {
    profile = mockDB.findOne('patientProfiles', { userId: user.id });
  }

  // Generate token
  const token = generateToken({
    id: user.id,
    email: user.email,
    role: user.role,
  });

  const userData = {
    id: user.id,
    email: user.email,
    role: user.role,
    fullName: user.fullName || user.email,
    isActive: user.isActive !== false,
  };

  if (profile) {
    if (user.role === 'doctor') {
      userData.fullName = profile.fullName || user.email;
      userData.doctorProfile = {
        id: profile.id,
        fullName: profile.fullName,
        specialization: profile.specialty || profile.specialization,
        approvalStatus: profile.approvalStatus,
        rejectionReason: profile.rejectionReason || null,
      };
    } else if (user.role === 'patient') {
      userData.fullName = profile.fullName || user.email;
      userData.patientProfile = {
        id: profile.id,
        fullName: profile.fullName,
      };
    }
  }

  return {
    user: userData,
    token,
  };
}

/**
 * Get user by ID (Mock version)
 */
export async function getUserByIdMock(userId) {
  const user = mockDB.findOne('users', { id: parseInt(userId) });

  if (!user) {
    throw new Error('User not found');
  }

  let profile = null;
  if (user.role === 'doctor') {
    profile = mockDB.findOne('doctorProfiles', { userId: user.id });
  } else if (user.role === 'patient') {
    profile = mockDB.findOne('patientProfiles', { userId: user.id });
  }

  const userData = {
    id: user.id,
    email: user.email,
    role: user.role,
    fullName: user.fullName || user.email,
    isActive: user.isActive !== false,
  };

  if (profile) {
    userData.fullName = profile.fullName || user.email;
    if (user.role === 'doctor') {
      userData.doctorProfile = profile;
    } else if (user.role === 'patient') {
      userData.patientProfile = profile;
    }
  }

  return userData;
}

export function validateSecurityConfig() {
  if (!process.env.JWT_SECRET) {
    throw new Error('SECURITY ERROR: JWT_SECRET environment variable is required.');
  }

  if (process.env.JWT_SECRET.length < 32) {
    throw new Error('SECURITY ERROR: JWT_SECRET must be at least 32 characters long.');
  }
}
