import { verifyToken, getUserById } from '../services/authService.js';

// Extracts the JWT token from the "Authorization: Bearer <token>" header.
export function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;

  const [scheme, token] = authHeader.split(' ');
  return scheme === 'Bearer' && token ? token : null;
}

// Middleware that verifies the JWT, loads the latest user from PostgreSQL,
// blocks inactive accounts, and attaches req.user for downstream handlers.
export function requireAuth(models) {
  return async (req, res, next) => {
    try {
      // 1. Read token from request header.
      const token = extractToken(req);
      if (!token) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }

      // 2. Verify token signature and expiry.
      let decoded;
      try {
        decoded = verifyToken(token);
      } catch (error) {
        const message = error.message === 'Token has expired' ? 'Token has expired' : 'Invalid token';
        return res.status(401).json({ success: false, message });
      }

      // 3. Fetch fresh user record so role/status changes take effect immediately.
      let user;
      try {
        user = await getUserById(models, decoded.id);
      } catch {
        return res.status(401).json({ success: false, message: 'User not found' });
      }

      // 4. Reject deactivated accounts even if their token has not expired.
      if (user.isActive === false) {
        return res.status(403).json({ success: false, message: 'Account is inactive' });
      }

      req.user = user;
      return next();
    } catch (error) {
      console.error('Authentication error:', error);
      return res.status(500).json({ success: false, message: 'Internal server error' });
    }
  };
}
