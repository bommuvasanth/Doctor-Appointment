/**
 * Authentication Routes
 * Defines all authentication-related API endpoints
 */

import { Router } from 'express';
import {
  createRegisterPatientController,
  createRegisterDoctorController,
  createLoginController,
  createGetCurrentUserController,
  createLogoutController,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { deleteFile, uploadDoctorRegistrationFiles } from '../config/multer.js';

/**
 * Create authentication router
 * @param {Object} models - Sequelize models
 * @param {Object} sequelize - Sequelize instance
 * @returns {Router} - Express router
 */
export function createAuthRouter(models, sequelize) {
  const router = Router();
  const uploadDoctorRegistration = (req, res, next) => {
    uploadDoctorRegistrationFiles.fields([
      { name: 'profileImage', maxCount: 1 },
      { name: 'certificate', maxCount: 1 },
    ])(req, res, (error) => {
      if (error) {
        Object.values(req.files || {}).flat().forEach((file) => deleteFile(file.path));
        const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        return res.status(status).json({ success: false, message: error.message });
      }
      next();
    });
  };

  // Public routes (no authentication required)

  /**
   * @route   POST /api/auth/register/patient
   * @desc    Register a new patient
   * @access  Public
   * @body    { name, email, phone, password }
   */
  router.post('/register/patient', createRegisterPatientController(models));

  /**
   * @route   POST /api/auth/register/doctor
   * @desc    Register a new doctor
   * @access  Public
   * @body    { name, email, phone, password, specialization, qualification, experience, consultationFee, bio }
   */
  router.post('/register/doctor', uploadDoctorRegistration, createRegisterDoctorController(models, sequelize));

  /**
   * @route   POST /api/auth/login
   * @desc    Authenticate user and get token
   * @access  Public
   * @body    { email, password }
   */
  router.post('/login', createLoginController(models));

  // Protected routes (authentication required)

  /**
   * @route   GET /api/auth/me
   * @desc    Get current authenticated user
   * @access  Private (requires valid JWT)
   * @header  Authorization: Bearer <token>
   */
  router.get('/me', requireAuth(models), createGetCurrentUserController());

  /**
   * @route   POST /api/auth/logout
   * @desc    Logout user (stateless - client removes token)
   * @access  Private (requires valid JWT)
   * @header  Authorization: Bearer <token>
   */
  router.post('/logout', requireAuth(models), createLogoutController());

  return router;
}

export default createAuthRouter;
