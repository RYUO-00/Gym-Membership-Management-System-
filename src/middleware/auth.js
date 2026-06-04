const { verifyAccessToken } = require('../utils/jwt');
const User = require('../models/User');
const { sendError } = require('../utils/response');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, 401, 'Access token missing or malformed');
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    const user = await User.findById(decoded.id).select('-password -refreshTokens');
    if (!user) return sendError(res, 401, 'User not found');
    if (user.isBlocked) return sendError(res, 403, 'Your account has been blocked. Contact admin.');
    if (!user.isActive) return sendError(res, 403, 'Account is inactive');

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') return sendError(res, 401, 'Access token expired');
    if (err.name === 'JsonWebTokenError') return sendError(res, 401, 'Invalid access token');
    return sendError(res, 500, 'Authentication error');
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return sendError(res, 403, `Access denied. Required role(s): ${roles.join(', ')}`);
    }
    next();
  };
};

module.exports = { authenticate, authorize };
