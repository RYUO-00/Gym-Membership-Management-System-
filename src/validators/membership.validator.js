const { body, param } = require('express-validator');

const createPlanValidator = [
  body('planName').trim().notEmpty().withMessage('Plan name is required'),
  body('price.amount').isFloat({ min: 0 }).withMessage('Price amount must be non-negative'),
  body('price.currency').optional().isLength({ min: 3, max: 3 }).withMessage('Currency must be 3 chars'),
  body('price.billingCycle')
    .optional()
    .isIn(['monthly', 'quarterly', 'yearly']).withMessage('Invalid billing cycle'),
  body('duration.value').isInt({ min: 1 }).withMessage('Duration value must be positive'),
  body('duration.unit')
    .optional()
    .isIn(['days', 'months', 'years']).withMessage('Invalid duration unit'),
  body('features').optional().isArray().withMessage('Features must be an array'),
  body('features.*').optional().isString().trim(),
];

const subscribePlanValidator = [
  body('planId').notEmpty().withMessage('Plan ID is required').isMongoId().withMessage('Invalid plan ID'),
  body('paymentStatus')
    .optional()
    .isIn(['paid', 'pending']).withMessage('Invalid payment status'),
  body('transactionId').optional().isString().trim(),
  body('notes').optional().isString().trim(),
];

module.exports = { createPlanValidator, subscribePlanValidator };
