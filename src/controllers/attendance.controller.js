const Attendance = require('../models/Attendance');
const Membership = require('../models/Membership');
const { sendSuccess, sendError, paginate, paginationMeta } = require('../utils/response');
const mongoose = require('mongoose');

const getDateOnly = (date = new Date()) => {
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

// POST /api/attendance/checkin
const checkIn = async (req, res) => {
  try {
    const memberId = req.user._id;

    // Must have active membership
    const activeMembership = await Membership.findOne({ member: memberId, status: 'active' });
    if (!activeMembership) return sendError(res, 403, 'No active membership. Please subscribe to check in.');
    if (activeMembership.expiryDate < new Date()) {
      await Membership.updateOne({ _id: activeMembership._id }, { status: 'expired' });
      return sendError(res, 403, 'Your membership has expired. Please renew to check in.');
    }

    const today = getDateOnly();
    const existing = await Attendance.findOne({ member: memberId, date: today });
    if (existing) {
      if (existing.status === 'present') return sendError(res, 409, 'You already checked in today. Please check out first.');
      if (existing.status === 'checked-out') return sendError(res, 409, 'You have already completed your attendance for today.');
    }

    const attendance = await Attendance.create({
      member: memberId,
      date: today,
      checkIn: new Date(),
    });

    return sendSuccess(res, 201, 'Check-in successful', attendance);
  } catch (err) {
    if (err.code === 11000) return sendError(res, 409, 'Attendance entry already exists for today');
    return sendError(res, 500, err.message);
  }
};

// POST /api/attendance/checkout
const checkOut = async (req, res) => {
  try {
    const today = getDateOnly();
    const attendance = await Attendance.findOne({
      member: req.user._id,
      date: today,
      status: 'present',
    });

    if (!attendance) return sendError(res, 404, 'No active check-in found for today');

    const checkOutTime = new Date();
    const durationMs = checkOutTime - attendance.checkIn;
    const durationMinutes = Math.round(durationMs / 60000);

    attendance.checkOut = checkOutTime;
    attendance.duration = durationMinutes;
    attendance.status = 'checked-out';
    await attendance.save();

    return sendSuccess(res, 200, 'Check-out successful', attendance);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// GET /api/attendance/history  — member's own history
const getMyHistory = async (req, res) => {
  try {
    const filter = { member: req.user._id };
    if (req.query.startDate) filter.date = { $gte: new Date(req.query.startDate) };
    if (req.query.endDate) filter.date = { ...filter.date, $lte: new Date(req.query.endDate) };

    const { skip, limit, page } = paginate(req.query.page, req.query.limit);
    const [records, total] = await Promise.all([
      Attendance.find(filter).sort({ date: -1 }).skip(skip).limit(limit),
      Attendance.countDocuments(filter),
    ]);
    return sendSuccess(res, 200, 'Attendance history fetched', records, paginationMeta(total, page, limit));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// GET /api/attendance/monthly-report?year=2024&month=6
const getMonthlyReport = async (req, res) => {
  try {
    const memberId = req.user.role === 'admin' ? req.query.memberId : req.user._id;
    const year = parseInt(req.query.year) || new Date().getFullYear();
    const month = parseInt(req.query.month) - 1 || new Date().getMonth(); // 0-indexed

    const start = new Date(year, month, 1);
    const end = new Date(year, month + 1, 0, 23, 59, 59);

    const records = await Attendance.find({
      member: memberId,
      date: { $gte: start, $lte: end },
    }).sort({ date: 1 });

    const totalDays = records.length;
    const totalDuration = records.reduce((sum, r) => sum + (r.duration || 0), 0);
    const avgDuration = totalDays > 0 ? Math.round(totalDuration / totalDays) : 0;

    return sendSuccess(res, 200, 'Monthly report fetched', {
      year, month: month + 1, totalDays, totalDuration, avgDuration,
      records,
    });
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// GET /api/attendance/today  (admin/trainer) — today's attendance across all members
const getTodayAttendance = async (req, res) => {
  try {
    const today = getDateOnly();
    const { skip, limit, page } = paginate(req.query.page, req.query.limit);

    const filter = { date: today };
    if (req.query.status) filter.status = req.query.status;

    const [records, total] = await Promise.all([
      Attendance.find(filter)
        .populate('member', 'name email phone')
        .sort({ checkIn: -1 }).skip(skip).limit(limit),
      Attendance.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, "Today's attendance", records, paginationMeta(total, page, limit));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// GET /api/attendance/active-members  — currently checked-in members
const getActiveMembers = async (req, res) => {
  try {
    const today = getDateOnly();
    const active = await Attendance.find({ date: today, status: 'present' })
      .populate('member', 'name email phone');
    return sendSuccess(res, 200, 'Active members right now', active);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// GET /api/attendance/member/:memberId  (admin/trainer)
const getMemberAttendance = async (req, res) => {
  try {
    const filter = { member: req.params.memberId };
    if (req.query.startDate) filter.date = { $gte: new Date(req.query.startDate) };
    if (req.query.endDate) filter.date = { ...filter.date, $lte: new Date(req.query.endDate) };

    const { skip, limit, page } = paginate(req.query.page, req.query.limit);
    const [records, total] = await Promise.all([
      Attendance.find(filter).sort({ date: -1 }).skip(skip).limit(limit),
      Attendance.countDocuments(filter),
    ]);
    return sendSuccess(res, 200, 'Member attendance fetched', records, paginationMeta(total, page, limit));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

module.exports = {
  checkIn, checkOut, getMyHistory, getMonthlyReport,
  getTodayAttendance, getActiveMembers, getMemberAttendance,
};
