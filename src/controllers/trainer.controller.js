const User = require('../models/User');
const Workout = require('../models/Workout');
const Membership = require('../models/Membership');
const { sendSuccess, sendError, paginate, paginationMeta } = require('../utils/response');

// GET /api/trainer/members  — trainer sees their assigned members
const getAssignedMembers = async (req, res) => {
  try {
    const { skip, limit, page } = paginate(req.query.page, req.query.limit);
    const filter = { role: 'member', assignedTrainer: req.user._id, isActive: true };

    const [members, total] = await Promise.all([
      User.find(filter)
        .select('-password -refreshTokens')
        .skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);
    return sendSuccess(res, 200, 'Assigned members fetched', members, paginationMeta(total, page, limit));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// POST /api/trainer/assign-member  — admin assigns a trainer to a member
const assignTrainer = async (req, res) => {
  try {
    const { memberId, trainerId } = req.body;

    const trainer = await User.findOne({ _id: trainerId, role: 'trainer', isBlocked: false });
    if (!trainer) return sendError(res, 404, 'Trainer not found or is blocked');

    const member = await User.findOneAndUpdate(
      { _id: memberId, role: 'member' },
      { assignedTrainer: trainerId },
      { new: true }
    ).select('-password -refreshTokens').populate('assignedTrainer', 'name email');

    if (!member) return sendError(res, 404, 'Member not found');
    return sendSuccess(res, 200, 'Trainer assigned to member', member);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// POST /api/trainer/workouts
const createWorkout = async (req, res) => {
  try {
    const { memberId, ...workoutData } = req.body;

    // Validate member exists and is assigned to this trainer (unless admin)
    const memberQuery = { _id: memberId, role: 'member' };
    if (req.user.role === 'trainer') memberQuery.assignedTrainer = req.user._id;

    const member = await User.findOne(memberQuery);
    if (!member) return sendError(res, 404, 'Member not found or not assigned to you');

    // Check member has active membership
    const activeMembership = await Membership.findOne({ member: memberId, status: 'active' });
    if (!activeMembership) return sendError(res, 400, 'Member does not have an active membership');

    const workout = await Workout.create({
      ...workoutData,
      trainer: req.user._id,
      member: memberId,
    });

    await workout.populate([
      { path: 'trainer', select: 'name email' },
      { path: 'member', select: 'name email' },
    ]);

    return sendSuccess(res, 201, 'Workout plan created', workout);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// GET /api/trainer/workouts  — trainer sees all their workout plans
const getTrainerWorkouts = async (req, res) => {
  try {
    const filter = { trainer: req.user._id };
    if (req.query.memberId) filter.member = req.query.memberId;
    if (req.query.status) filter.status = req.query.status;

    const { skip, limit, page } = paginate(req.query.page, req.query.limit);
    const [workouts, total] = await Promise.all([
      Workout.find(filter)
        .populate('member', 'name email')
        .sort({ createdAt: -1 }).skip(skip).limit(limit),
      Workout.countDocuments(filter),
    ]);
    return sendSuccess(res, 200, 'Workouts fetched', workouts, paginationMeta(total, page, limit));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// GET /api/member/workouts  — member sees their own workouts
const getMemberWorkouts = async (req, res) => {
  try {
    const filter = { member: req.user._id };
    if (req.query.status) filter.status = req.query.status;

    const { skip, limit, page } = paginate(req.query.page, req.query.limit);
    const [workouts, total] = await Promise.all([
      Workout.find(filter)
        .populate('trainer', 'name email specializations')
        .sort({ createdAt: -1 }).skip(skip).limit(limit),
      Workout.countDocuments(filter),
    ]);
    return sendSuccess(res, 200, 'Your workouts fetched', workouts, paginationMeta(total, page, limit));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// GET /api/trainer/workouts/:id
const getWorkout = async (req, res) => {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role === 'trainer') filter.trainer = req.user._id;
    if (req.user.role === 'member') filter.member = req.user._id;

    const workout = await Workout.findOne(filter)
      .populate('trainer', 'name email specializations')
      .populate('member', 'name email');
    if (!workout) return sendError(res, 404, 'Workout not found');
    return sendSuccess(res, 200, 'Workout fetched', workout);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// PUT /api/trainer/workouts/:id
const updateWorkout = async (req, res) => {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role === 'trainer') filter.trainer = req.user._id;

    const workout = await Workout.findOneAndUpdate(filter, req.body, {
      new: true, runValidators: true,
    }).populate([
      { path: 'trainer', select: 'name email' },
      { path: 'member', select: 'name email' },
    ]);
    if (!workout) return sendError(res, 404, 'Workout not found');
    return sendSuccess(res, 200, 'Workout updated', workout);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// DELETE /api/trainer/workouts/:id
const deleteWorkout = async (req, res) => {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role === 'trainer') filter.trainer = req.user._id;

    const workout = await Workout.findOneAndDelete(filter);
    if (!workout) return sendError(res, 404, 'Workout not found');
    return sendSuccess(res, 200, 'Workout deleted');
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

module.exports = {
  getAssignedMembers, assignTrainer,
  createWorkout, getTrainerWorkouts, getMemberWorkouts,
  getWorkout, updateWorkout, deleteWorkout,
};
