const User = require('../models/User');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const { sendSuccess, sendError } = require('../utils/response');

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const { name, email, password, role, phone, dateOfBirth, gender, address } = req.body;

    const existing = await User.findOne({ email });
    if (existing) return sendError(res, 409, 'Email is already registered');

    // Prevent registering as admin via public API
    const safeRole = role === 'admin' ? 'member' : (role || 'member');

    const user = await User.create({ name, email, password, role: safeRole, phone, dateOfBirth, gender, address });

    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id);

    user.refreshTokens.push({ token: refreshToken });
    await user.save();

    return sendSuccess(res, 201, 'Registration successful', {
      user: {
        _id: user._id, name: user.name, email: user.email,
        role: user.role, phone: user.phone,
      },
      accessToken,
      refreshToken,
    });
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) return sendError(res, 401, 'Invalid email or password');
    if (user.isBlocked) return sendError(res, 403, 'Your account has been blocked. Contact admin.');

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return sendError(res, 401, 'Invalid email or password');

    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id);

    user.refreshTokens.push({ token: refreshToken });
    // Keep max 5 refresh tokens per user
    if (user.refreshTokens.length > 5) user.refreshTokens.shift();
    await user.save();

    return sendSuccess(res, 200, 'Login successful', {
      user: {
        _id: user._id, name: user.name, email: user.email,
        role: user.role, phone: user.phone,
      },
      accessToken,
      refreshToken,
    });
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// POST /api/auth/refresh
const refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return sendError(res, 400, 'Refresh token is required');

    const decoded = verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded.id);
    if (!user) return sendError(res, 401, 'Invalid refresh token');

    const tokenExists = user.refreshTokens.some((t) => t.token === refreshToken);
    if (!tokenExists) return sendError(res, 401, 'Refresh token revoked or not found');

    const newAccessToken = generateAccessToken(user._id, user.role);
    const newRefreshToken = generateRefreshToken(user._id);

    // Replace old refresh token
    user.refreshTokens = user.refreshTokens.filter((t) => t.token !== refreshToken);
    user.refreshTokens.push({ token: newRefreshToken });
    await user.save();

    return sendSuccess(res, 200, 'Tokens refreshed', {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (err) {
    if (err.name === 'TokenExpiredError') return sendError(res, 401, 'Refresh token expired, please login again');
    return sendError(res, 401, 'Invalid refresh token');
  }
};

// POST /api/auth/logout
const logout = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    const user = await User.findById(req.user._id);
    if (refreshToken) {
      user.refreshTokens = user.refreshTokens.filter((t) => t.token !== refreshToken);
    } else {
      user.refreshTokens = []; // logout all devices
    }
    await user.save();
    return sendSuccess(res, 200, 'Logged out successfully');
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// PUT /api/auth/change-password
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) return sendError(res, 400, 'Current password is incorrect');
    user.password = newPassword;
    user.refreshTokens = []; // Invalidate all sessions on password change
    await user.save();
    return sendSuccess(res, 200, 'Password changed successfully. Please login again.');
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('assignedTrainer', 'name email specializations')
      .select('-refreshTokens');
    return sendSuccess(res, 200, 'Profile fetched', user);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// PUT /api/auth/profile
const updateProfile = async (req, res) => {
  try {
    const allowed = ['name', 'phone', 'dateOfBirth', 'gender', 'address', 'bio'];
    const updates = {};
    allowed.forEach((key) => { if (req.body[key] !== undefined) updates[key] = req.body[key]; });

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true, runValidators: true,
    }).select('-refreshTokens -password');

    return sendSuccess(res, 200, 'Profile updated', user);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

module.exports = { register, login, refreshToken, logout, changePassword, getMe, updateProfile };
