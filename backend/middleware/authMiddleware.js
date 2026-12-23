import { verifyToken, getUserById } from '../services/authService.js';

export function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;

  const [scheme, token] = authHeader.split(' ');
  return scheme === 'Bearer' && token ? token : null;
}

export function requireAuth(models) {
  return async (req, res, next) => {
    try {
      const token = extractToken(req);
      if (!token) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }

      let decoded;
      try {
        decoded = verifyToken(token);
      } catch (error) {
        const message = error.message === 'Token has expired' ? 'Token has expired' : 'Invalid token';
        return res.status(401).json({ success: false, message });
      }

      let user;
      try {
        user = await getUserById(models, decoded.id);
      } catch {
        return res.status(401).json({ success: false, message: 'User not found' });
      }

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
