/**
 * Role-Based Access Control Middleware
 * Verifies user roles and permissions for protected endpoints
 */

/**
 * Middleware to require specific role(s)
 * Must be used after requireAuth middleware
 * @param {...string} allowedRoles - Allowed roles (e.g., 'patient', 'doctor', 'admin')
 * @returns {Function} - Express middleware
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    // Ensure user is attached to request (by requireAuth middleware)
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    // Verify user role from database (never trust client-supplied roles)
    const userRole = req.user.role;

    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: insufficient permissions',
      });
    }

    next();
  };
}

/**
 * Middleware to require patient role
 * Must be used after requireAuth middleware
 * @returns {Function} - Express middleware
 */
export function requirePatient() {
  return requireRole('patient');
}

/**
 * Middleware to require doctor role
 * Must be used after requireAuth middleware
 * @returns {Function} - Express middleware
 */
export function requireDoctor() {
  return requireRole('doctor');
}

/**
 * Middleware to require admin role
 * Must be used after requireAuth middleware
 * @returns {Function} - Express middleware
 */
export function requireAdmin() {
  return requireRole('admin');
}

/**
 * Middleware to require approved doctor status
 * Checks that doctor has been approved before allowing access to protected functionality
 * Must be used after requireAuth and requireDoctor middleware
 * @returns {Function} - Express middleware
 */
export function requireApprovedDoctor() {
  return (req, res, next) => {
    // Ensure user is attached to request
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    // Verify user is a doctor
    if (req.user.role !== 'doctor') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: doctor role required',
      });
    }

    // Check doctor profile exists
    if (!req.user.doctorProfile) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: doctor profile not found',
      });
    }

    const approvalStatus = req.user.doctorProfile.approvalStatus;

    if (approvalStatus === 'pending') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: doctor account is pending approval',
      });
    }

    if (approvalStatus === 'rejected') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: doctor account has been rejected',
      });
    }

    if (approvalStatus !== 'approved') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: invalid approval status',
      });
    }

    next();
  };
}
