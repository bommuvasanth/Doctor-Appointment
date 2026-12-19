/**
 * Authentication Controller
 * Handles HTTP requests for authentication endpoints
 */

import {
  validatePatientRegistration,
  validateDoctorRegistration,
  validateLogin,
} from '../validators/authValidators.js';
import { validateCertificateUpload } from '../validators/doctorValidators.js';
import {
  registerPatient,
  registerDoctor,
  authenticateUser,
  getUserById,
} from '../services/authService.js';
import {
  registerPatientMock,
  registerDoctorMock,
  authenticateUserMock,
  getUserByIdMock,
} from '../services/authServiceMock.js';
import { deleteFile } from '../config/multer.js';

/**
 * Register a new patient
 * POST /api/auth/register/patient
 */
export function createRegisterPatientController(models) {
  return async (req, res) => {
    try {
      const validation = validatePatientRegistration(req.body);
      if (!validation.isValid) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
      }

      const useMockData = process.env.USE_MOCK_DATA === 'true';
      const user = useMockData
        ? await registerPatientMock(req.body)
        : await registerPatient(models, req.body);

      return res.status(201).json({ success: true, message: 'Patient registered successfully', data: { user } });
    } catch (error) {
      console.error('Patient registration error:', error);
      if (error.message === 'Email is already registered') {
        return res.status(409).json({ success: false, message: error.message });
      }
      return res.status(500).json({ success: false, message: 'Registration failed' });
    }
  };
}

/**
 * Register a new doctor
 * POST /api/auth/register/doctor
 */
export function createRegisterDoctorController(models, sequelize) {
  return async (req, res) => {
    const uploadedFiles = Object.values(req.files || {}).flat();
    const profileImage = req.files?.profileImage?.[0];
    const certificateFile = req.files?.certificate?.[0];
    const removeUploadedFiles = () => uploadedFiles.forEach((file) => deleteFile(file.path));
    try {
      const validation = validateDoctorRegistration(req.body);
      if (!validation.isValid) {
        removeUploadedFiles();
        return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
      }
      if (profileImage && profileImage.size > 2 * 1024 * 1024) {
        removeUploadedFiles();
        return res.status(400).json({ success: false, message: 'Profile photos must be 2 MB or smaller.' });
      }
      const certificateName = certificateFile
        ? req.body.certificateName?.trim() || certificateFile.originalname
        : undefined;
      if (certificateFile) {
        const certificateValidation = validateCertificateUpload({ certificateName });
        if (!certificateValidation.isValid) {
          removeUploadedFiles();
          return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: certificateValidation.errors,
          });
        }
      }

      const registrationData = {
        ...req.body,
        profileImageUrl: profileImage ? `/uploads/doctors/${profileImage.filename}` : null,
        certificateFile,
        certificateName,
      };
      const useMockData = process.env.USE_MOCK_DATA === 'true';
      const result = useMockData
        ? await registerDoctorMock(registrationData)
        : await registerDoctor(models, sequelize, registrationData);

      return res.status(201).json({ success: true, message: 'Doctor registered successfully. Your account is pending approval.', data: result });
    } catch (error) {
      removeUploadedFiles();
      console.error('Doctor registration error:', error);
      if (error.message === 'Email is already registered') {
        return res.status(409).json({ success: false, message: error.message });
      }
      return res.status(500).json({ success: false, message: 'Registration failed' });
    }
  };
}

/**
 * Login user
 * POST /api/auth/login
 */
export function createLoginController(models) {
  return async (req, res) => {
    try {
      // Validate input
      const validation = validateLogin(req.body);
      if (!validation.isValid) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: validation.errors,
        });
      }

      // Check if we're in mock mode
      const useMockData = process.env.USE_MOCK_DATA === 'true';
      
      // Authenticate user
      let result;
      if (useMockData) {
        result = await authenticateUserMock(req.body.email, req.body.password);
      } else {
        result = await authenticateUser(models, req.body.email, req.body.password);
      }
      
      const { user, token } = result;

      return res.status(200).json({
        success: true,
        message: 'Login successful',
        data: {
          user,
          token,
        },
      });
    } catch (error) {
      console.error('Login error:', error.message);

      // Generic error message for security (don't reveal if user exists)
      if (
        error.message === 'Invalid email or password' ||
        error.message === 'User not found'
      ) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password',
        });
      }

      // Specific error for inactive account
      if (error.message === 'Account is inactive') {
        return res.status(403).json({
          success: false,
          message: 'Account is inactive',
        });
      }

      return res.status(500).json({
        success: false,
        message: 'Login failed',
      });
    }
  };
}

/**
 * Get current authenticated user
 * GET /api/auth/me
 */
export function createGetCurrentUserController() {
  return async (req, res) => {
    try {
      // User is already attached to req by requireAuth middleware
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }

      return res.status(200).json({
        success: true,
        message: 'User retrieved successfully',
        data: {
          user: req.user,
        },
      });
    } catch (error) {
      console.error('Get current user error:', error);

      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve user',
      });
    }
  };
}

/**
 * Logout user
 * POST /api/auth/logout
 * 
 * Note: This is a stateless JWT implementation.
 * The token will continue to be valid until it expires.
 * 
 * Client-side behavior:
 * - Remove token from local storage/cookies
 * - Redirect to login page
 * 
 * Server-side behavior:
 * - No server-side session invalidation (stateless JWT)
 * - Token will naturally expire based on JWT_EXPIRES_IN
 * 
 * For true token invalidation, implement one of:
 * 1. Token blacklist (store revoked tokens in database/cache)
 * 2. Token versioning (increment version in user record on logout)
 * 3. Short-lived access tokens with refresh tokens
 */
export function createLogoutController() {
  return async (req, res) => {
    try {
      return res.status(200).json({
        success: true,
        message: 'Logout successful. Please remove the token from client storage.',
      });
    } catch (error) {
      console.error('Logout error:', error);

      return res.status(500).json({
        success: false,
        message: 'Logout failed',
      });
    }
  };
}
