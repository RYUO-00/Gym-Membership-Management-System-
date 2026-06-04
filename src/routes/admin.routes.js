const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const {
  getAllUsers, getUser, blockUser, unblockUser, createAdmin,
  updateUser, getDashboard, getSubscriptionReport, getAttendanceReport, getAllTrainers,
} = require('../controllers/admin.controller');

const adminAuth = [authenticate, authorize('admin')];

router.get('/dashboard', ...adminAuth, getDashboard);
router.get('/users', ...adminAuth, getAllUsers);
router.get('/users/:id', ...adminAuth, getUser);
router.put('/users/:id', ...adminAuth, updateUser);
router.put('/users/:id/block', ...adminAuth, blockUser);
router.put('/users/:id/unblock', ...adminAuth, unblockUser);
router.post('/create-admin', ...adminAuth, createAdmin);
router.get('/trainers', ...adminAuth, getAllTrainers);
router.get('/reports/subscriptions', ...adminAuth, getSubscriptionReport);
router.get('/reports/attendance', ...adminAuth, getAttendanceReport);

module.exports = router;
