const MembershipPlan = require('../models/MembershipPlan');
const Membership = require('../models/Membership');
const { sendSuccess, sendError, paginate, paginationMeta } = require('../utils/response');
const mongoose = require('mongoose');

// ──────────────────────────────────────────────
// PLAN MANAGEMENT (Admin)
// ──────────────────────────────────────────────

// POST /api/membership/plans
const createPlan = async (req, res) => {
  try {
    const plan = await MembershipPlan.create({ ...req.body, createdBy: req.user._id });
    return sendSuccess(res, 201, 'Membership plan created', plan);
  } catch (err) {
    if (err.code === 11000) return sendError(res, 409, 'Plan name already exists');
    return sendError(res, 500, err.message);
  }
};

// GET /api/membership/plans
const getPlans = async (req, res) => {
  try {
    const filter = {};
    if (req.user.role !== 'admin') filter.status = 'active';
    if (req.query.status) filter.status = req.query.status;

    const { skip, limit, page } = paginate(req.query.page, req.query.limit);
    const [plans, total] = await Promise.all([
      MembershipPlan.find(filter).sort({ 'price.amount': 1 }).skip(skip).limit(limit),
      MembershipPlan.countDocuments(filter),
    ]);
    return sendSuccess(res, 200, 'Plans fetched', plans, paginationMeta(total, page, limit));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// GET /api/membership/plans/:id
const getPlan = async (req, res) => {
  try {
    const plan = await MembershipPlan.findById(req.params.id);
    if (!plan) return sendError(res, 404, 'Plan not found');
    return sendSuccess(res, 200, 'Plan fetched', plan);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// PUT /api/membership/plans/:id
const updatePlan = async (req, res) => {
  try {
    const plan = await MembershipPlan.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true,
    });
    if (!plan) return sendError(res, 404, 'Plan not found');
    return sendSuccess(res, 200, 'Plan updated', plan);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// DELETE /api/membership/plans/:id
const deletePlan = async (req, res) => {
  try {
    const plan = await MembershipPlan.findByIdAndUpdate(
      req.params.id,
      { status: 'discontinued' },
      { new: true }
    );
    if (!plan) return sendError(res, 404, 'Plan not found');
    return sendSuccess(res, 200, 'Plan discontinued');
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// ──────────────────────────────────────────────
// SUBSCRIPTIONS
// ──────────────────────────────────────────────

// Helper to compute expiry date
const computeExpiry = (startDate, plan) => {
  const d = new Date(startDate);
  const { value, unit } = plan.duration;
  if (unit === 'days') d.setDate(d.getDate() + value);
  else if (unit === 'months') d.setMonth(d.getMonth() + value);
  else if (unit === 'years') d.setFullYear(d.getFullYear() + value);
  return d;
};

// POST /api/membership/subscribe
const subscribe = async (req, res) => {
  try {
    const { planId, paymentStatus, transactionId, notes } = req.body;
    const memberId = req.user._id;

    const plan = await MembershipPlan.findById(planId);
    if (!plan) return sendError(res, 404, 'Plan not found');
    if (plan.status !== 'active') return sendError(res, 400, 'This plan is not available');

    // Check active membership
    const activeMembership = await Membership.findOne({ member: memberId, status: 'active' });
    if (activeMembership) return sendError(res, 409, 'You already have an active membership. Please renew or wait for it to expire.');

    const startDate = new Date();
    const expiryDate = computeExpiry(startDate, plan);

    const membership = await Membership.create({
      member: memberId,
      plan: planId,
      startDate,
      expiryDate,
      amountPaid: plan.price.amount,
      paymentStatus: paymentStatus || 'paid',
      transactionId,
      notes,
    });

    await membership.populate('plan', 'planName price duration features');
    return sendSuccess(res, 201, 'Membership subscribed successfully', membership);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// POST /api/membership/:id/renew
const renewMembership = async (req, res) => {
  try {
    const membership = await Membership.findOne({
      _id: req.params.id,
      member: req.user._id,
    }).populate('plan');

    if (!membership) return sendError(res, 404, 'Membership not found');
    if (!['active', 'expired'].includes(membership.status)) {
      return sendError(res, 400, 'Only active or expired memberships can be renewed');
    }

    const planId = req.body.planId || membership.plan._id;
    const plan = await MembershipPlan.findById(planId);
    if (!plan || plan.status !== 'active') return sendError(res, 400, 'Plan not available');

    const previousExpiry = membership.expiryDate;
    // If still active, extend from current expiry; otherwise from now
    const baseDate = membership.status === 'active' && membership.expiryDate > new Date()
      ? membership.expiryDate : new Date();

    const newExpiry = computeExpiry(baseDate, plan);

    membership.renewalHistory.push({
      renewedAt: new Date(),
      previousExpiry,
      newExpiry,
      amountPaid: plan.price.amount,
      plan: plan._id,
    });

    membership.plan = plan._id;
    membership.expiryDate = newExpiry;
    membership.renewalDate = new Date();
    membership.amountPaid = plan.price.amount;
    membership.status = 'active';
    membership.paymentStatus = req.body.paymentStatus || 'paid';
    if (req.body.transactionId) membership.transactionId = req.body.transactionId;

    await membership.save();
    await membership.populate('plan', 'planName price duration features');

    return sendSuccess(res, 200, 'Membership renewed successfully', membership);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// GET /api/membership/my
const getMyMembership = async (req, res) => {
  try {
    const memberships = await Membership.find({ member: req.user._id })
      .populate('plan', 'planName price duration features')
      .sort({ createdAt: -1 });

    // Auto-update expired memberships
    const now = new Date();
    const updates = memberships
      .filter((m) => m.status === 'active' && m.expiryDate < now)
      .map((m) => Membership.updateOne({ _id: m._id }, { status: 'expired' }));
    if (updates.length) await Promise.all(updates);

    return sendSuccess(res, 200, 'Memberships fetched', memberships);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// GET /api/membership (admin)
const getAllMemberships = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.memberId) filter.member = req.query.memberId;

    const { skip, limit, page } = paginate(req.query.page, req.query.limit);
    const [memberships, total] = await Promise.all([
      Membership.find(filter)
        .populate('member', 'name email phone')
        .populate('plan', 'planName price duration')
        .sort({ createdAt: -1 }).skip(skip).limit(limit),
      Membership.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'Memberships fetched', memberships, paginationMeta(total, page, limit));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

// PUT /api/membership/:id/cancel (member or admin)
const cancelMembership = async (req, res) => {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role !== 'admin') filter.member = req.user._id;

    const membership = await Membership.findOneAndUpdate(
      { ...filter, status: 'active' },
      { status: 'cancelled' },
      { new: true }
    );
    if (!membership) return sendError(res, 404, 'Active membership not found');
    return sendSuccess(res, 200, 'Membership cancelled', membership);
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

module.exports = {
  createPlan, getPlans, getPlan, updatePlan, deletePlan,
  subscribe, renewMembership, getMyMembership, getAllMemberships, cancelMembership,
};
