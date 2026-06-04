const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');
const { createPlanValidator, subscribePlanValidator } = require('../validators/membership.validator');
const {
  createPlan, getPlans, getPlan, updatePlan, deletePlan,
  subscribe, renewMembership, getMyMembership, getAllMemberships, cancelMembership,
} = require('../controllers/membership.controller');

// Plans
router.get('/plans', authenticate, getPlans);
router.get('/plans/:id', authenticate, getPlan);
router.post('/plans', authenticate, authorize('admin'), createPlanValidator, handleValidationErrors, createPlan);
router.put('/plans/:id', authenticate, authorize('admin'), updatePlan);
router.delete('/plans/:id', authenticate, authorize('admin'), deletePlan);

// Subscriptions
router.get('/', authenticate, authorize('admin'), getAllMemberships);
router.get('/my', authenticate, authorize('member'), getMyMembership);
router.post('/subscribe', authenticate, authorize('member'), subscribePlanValidator, handleValidationErrors, subscribe);
router.post('/:id/renew', authenticate, authorize('member'), renewMembership);
router.put('/:id/cancel', authenticate, cancelMembership);

module.exports = router;
