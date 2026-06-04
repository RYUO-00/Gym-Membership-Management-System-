const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const {
  checkIn, checkOut, getMyHistory, getMonthlyReport,
  getTodayAttendance, getActiveMembers, getMemberAttendance,
} = require('../controllers/attendance.controller');

// Member routes
router.post('/checkin', authenticate, authorize('member'), checkIn);
router.post('/checkout', authenticate, authorize('member'), checkOut);
router.get('/history', authenticate, authorize('member'), getMyHistory);
router.get('/monthly-report', authenticate, getMonthlyReport);

// Admin/Trainer routes
router.get('/today', authenticate, authorize('admin', 'trainer'), getTodayAttendance);
router.get('/active', authenticate, authorize('admin', 'trainer'), getActiveMembers);
router.get('/member/:memberId', authenticate, authorize('admin', 'trainer'), getMemberAttendance);

module.exports = router;
