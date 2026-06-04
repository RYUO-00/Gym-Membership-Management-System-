const User = require('../models/User');
const Membership = require('../models/Membership');
const Attendance = require('../models/Attendance');
const Workout = require('../models/Workout');
const { sendSuccess, sendError, paginate, paginationMeta } = require('../utils/response');
const mongoose = require('mongoose');

// GET /api/admin/users
const getAllUsers = async (req, res) => {
  try {
    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.isBlocked !== undefined) filter.isBlocked = req.query.isBlocked === 'true';
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const { skip, limit, page } = paginate(req.query.page, req.query.limit);
    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password -refreshTokens')
        .populate('assignedTrainer', 'name email')
        .sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);
    return sendSuccess(res, 200, 'Users fetched', users, paginationMeta(total, page, limit));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// GET /api/admin/users/:id
const getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -refreshTokens')
      .populate('assignedTrainer', 'name email');
    if (!user) return sendError(res, 404, 'User not found');
    return sendSuccess(res, 200, 'User fetched', user);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// PUT /api/admin/users/:id/block
const blockUser = async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) return sendError(res, 400, 'You cannot block yourself');
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBlocked: true },
      { new: true }
    ).select('-password -refreshTokens');
    if (!user) return sendError(res, 404, 'User not found');
    return sendSuccess(res, 200, `User ${user.name} has been blocked`, user);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// PUT /api/admin/users/:id/unblock
const unblockUser = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBlocked: false },
      { new: true }
    ).select('-password -refreshTokens');
    if (!user) return sendError(res, 404, 'User not found');
    return sendSuccess(res, 200, `User ${user.name} has been unblocked`, user);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// POST /api/admin/create-admin  — create an admin user
const createAdmin = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return sendError(res, 409, 'Email already registered');
    const admin = await User.create({ name, email, password, role: 'admin', phone });
    return sendSuccess(res, 201, 'Admin created', {
      _id: admin._id, name: admin.name, email: admin.email, role: admin.role,
    });
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// PUT /api/admin/users/:id
const updateUser = async (req, res) => {
  try {
    const allowed = ['name', 'phone', 'role', 'isActive', 'assignedTrainer', 'specializations', 'experience', 'bio'];
    const updates = {};
    allowed.forEach((k) => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
      .select('-password -refreshTokens');
    if (!user) return sendError(res, 404, 'User not found');
    return sendSuccess(res, 200, 'User updated', user);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// GET /api/admin/dashboard  — overview analytics
const getDashboard = async (req, res) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [
      totalMembers, totalTrainers, totalAdmins,
      activeMembers, expiredMembers, cancelledMembers,
      todayAttendance, monthlyAttendance,
      newMembersThisMonth, revenueThisMonth,
      blockedUsers,
    ] = await Promise.all([
      User.countDocuments({ role: 'member' }),
      User.countDocuments({ role: 'trainer' }),
      User.countDocuments({ role: 'admin' }),
      Membership.countDocuments({ status: 'active' }),
      Membership.countDocuments({ status: 'expired' }),
      Membership.countDocuments({ status: 'cancelled' }),
      Attendance.countDocuments({ date: today }),
      Attendance.countDocuments({ date: { $gte: thirtyDaysAgo } }),
      User.countDocuments({ role: 'member', createdAt: { $gte: thirtyDaysAgo } }),
      Membership.aggregate([
        { $match: { createdAt: { $gte: thirtyDaysAgo }, paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$amountPaid' } } },
      ]),
      User.countDocuments({ isBlocked: true }),
    ]);

    return sendSuccess(res, 200, 'Dashboard data', {
      users: { total: totalMembers + totalTrainers + totalAdmins, members: totalMembers, trainers: totalTrainers, admins: totalAdmins, blocked: blockedUsers },
      memberships: { active: activeMembers, expired: expiredMembers, cancelled: cancelledMembers },
      attendance: { today: todayAttendance, last30Days: monthlyAttendance },
      revenue: { last30Days: revenueThisMonth[0]?.total || 0 },
      newMembers: { last30Days: newMembersThisMonth },
    });
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// GET /api/admin/reports/subscriptions
const getSubscriptionReport = async (req, res) => {
  try {
    const report = await Membership.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalRevenue: { $sum: '$amountPaid' },
        },
      },
      { $sort: { count: -1 } },
    ]);

    const planReport = await Membership.aggregate([
      { $group: { _id: '$plan', count: { $sum: 1 }, revenue: { $sum: '$amountPaid' } } },
      { $lookup: { from: 'membershipplans', localField: '_id', foreignField: '_id', as: 'plan' } },
      { $unwind: '$plan' },
      { $project: { planName: '$plan.planName', count: 1, revenue: 1 } },
      { $sort: { count: -1 } },
    ]);

    return sendSuccess(res, 200, 'Subscription report', { byStatus: report, byPlan: planReport });
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// GET /api/admin/reports/attendance
const getAttendanceReport = async (req, res) => {
  try {
    const year = parseInt(req.query.year) || new Date().getFullYear();
    const month = parseInt(req.query.month) || null;

    const matchStage = month
      ? {
          date: {
            $gte: new Date(year, month - 1, 1),
            $lte: new Date(year, month, 0, 23, 59, 59),
          },
        }
      : { date: { $gte: new Date(year, 0, 1), $lte: new Date(year, 11, 31, 23, 59, 59) } };

    const report = await Attendance.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: month ? { day: { $dayOfMonth: '$date' } } : { month: { $month: '$date' } },
          count: { $sum: 1 },
          avgDuration: { $avg: '$duration' },
        },
      },
      { $sort: { '_id.day': 1, '_id.month': 1 } },
    ]);

    return sendSuccess(res, 200, 'Attendance report', report);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// GET /api/admin/trainers — list all trainers
const getAllTrainers = async (req, res) => {
  try {
    const trainers = await User.find({ role: 'trainer' })
      .select('-password -refreshTokens');

    // Get assigned member counts
    const trainerIds = trainers.map((t) => t._id);
    const memberCounts = await User.aggregate([
      { $match: { role: 'member', assignedTrainer: { $in: trainerIds } } },
      { $group: { _id: '$assignedTrainer', count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(memberCounts.map((m) => [m._id.toString(), m.count]));

    const result = trainers.map((t) => ({
      ...t.toObject(),
      assignedMemberCount: countMap[t._id.toString()] || 0,
    }));

    return sendSuccess(res, 200, 'Trainers fetched', result);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

module.exports = {
  getAllUsers, getUser, blockUser, unblockUser, createAdmin,
  updateUser, getDashboard, getSubscriptionReport, getAttendanceReport, getAllTrainers,
};
