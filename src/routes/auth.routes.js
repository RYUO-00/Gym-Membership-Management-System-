const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');
const {
  registerValidator, loginValidator, changePasswordValidator,
} = require('../validators/auth.validator');
const {
  register, login, refreshToken, logout,
  changePassword, getMe, updateProfile,
} = require('../controllers/auth.controller');

router.post('/register', registerValidator, handleValidationErrors, register);
router.post('/login', loginValidator, handleValidationErrors, login);
router.post('/refresh', refreshToken);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);
router.put('/profile', authenticate, updateProfile);
router.put('/change-password', authenticate, changePasswordValidator, handleValidationErrors, changePassword);

module.exports = router;
