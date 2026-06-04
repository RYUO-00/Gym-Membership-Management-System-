const mongoose = require('mongoose');

const membershipPlanSchema = new mongoose.Schema(
  {
    planName: {
      type: String,
      required: [true, 'Plan name is required'],
      unique: true,
      trim: true,
    },
    price: {
      amount: {
        type: Number,
        required: [true, 'Price amount is required'],
        min: 0,
      },
      currency: {
        type: String,
        default: 'USD',
      },
      billingCycle: {
        type: String,
        enum: ['monthly', 'quarterly', 'yearly'],
        default: 'monthly',
      },
    },
    duration: {
      value: {
        type: Number,
        required: [true, 'Duration value is required'],
      },
      unit: {
        type: String,
        enum: ['days', 'months', 'years'],
        default: 'months',
      },
    },
    features: [
      {
        type: String,
        trim: true,
      },
    ],
    status: {
      type: String,
      enum: ['active', 'inactive', 'discontinued'],
      default: 'active',
    },
    maxMembers: {
      type: Number,
      default: null, // null = unlimited
    },
    description: {
      type: String,
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

membershipPlanSchema.index({ status: 1 });
membershipPlanSchema.index({ 'price.amount': 1 });

module.exports = mongoose.model('MembershipPlan', membershipPlanSchema);
