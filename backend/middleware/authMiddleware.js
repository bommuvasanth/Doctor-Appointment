/**
 * Authentication Middleware
 * Verifies JWT tokens and attaches user information to requests
 */

import { verifyToken, getUserById } from '../services/authService.js';
import { getUserByIdMock } from '../services/authServiceMock.js';

/**
 * Middleware to verify JWT token and attach user to request
 * @param {Object} models - Sequelize models
 * @returns {Function} - Express middleware
 */
export function requireAuth(models) {
  return async (req, res, next) => {
    try {
      // Extract token from Authorization header
      const authHeader = req.headers.authorization;

      if (!authHeader) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }

      // Check if Authorization header follows "Bearer <token>" format
      const parts = authHeader.split(' ');
      if (parts.length !== 2 || parts[0] !== 'Bearer') {
        return res.status(401).json({
          success: false,
          message: 'Invalid authorization header format',
        });
      }

      const token = parts[1];

      // Verify token
      let decoded;
      try {
        decoded = verifyToken(token);
      } catch (error) {
        if (error.message === 'Token has expired') {
          return res.status(401).json({
            success: false,
            message: 'Token has expired',
          });
        }
        return res.status(401).json({
          success: false,
          message: 'Invalid token',
        });
      }

      // Load current user from database to ensure account status and role are current
      let user;
      try {
        const useMockData = process.env.USE_MOCK_DATA === 'true';
        if (useMockData) {
          user = await getUserByIdMock(decoded.id);
        } else {
          user = await getUserById(models, decoded.id);
        }
      } catch (error) {
        return res.status(401).json({
          success: false,
          message: 'User not found',
        });
      }

      // Old mock fixtures without an isActive field remain enabled.
      if (user.isActive === false) {
        return res.status(403).json({
          success: false,
          message: 'Account is inactive',
        });
      }

      // Attach user to request object
      req.user = user;

      next();
    } catch (error) {
      console.error('Authentication error:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
      });
    }
  };
}

/**
 * Extract token from request (for optional authentication)
 * @param {Object} req - Express request
 * @returns {string|null} - Token or null
 */
export function extractToken(req) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1];
}
