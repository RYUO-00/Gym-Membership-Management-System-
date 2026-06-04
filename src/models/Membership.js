const mongoose = require('mongoose');

const membershipSchema = new mongoose.Schema(
  {
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MembershipPlan',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'expired', 'cancelled', 'pending', 'suspended'],
      default: 'active',
    },
    startDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    expiryDate: {
      type: Date,
      required: true,
    },
    renewalDate: {
      type: Date,
    },
    paymentStatus: {
      type: String,
      enum: ['paid', 'pending', 'failed', 'refunded'],
      default: 'paid',
    },
    amountPaid: {
      type: Number,
      required: true,
    },
    transactionId: {
      type: String,
      trim: true,
    },
    renewalHistory: [
      {
        renewedAt: { type: Date, default: Date.now },
        previousExpiry: Date,
        newExpiry: Date,
        amountPaid: Number,
        plan: { type: mongoose.Schema.Types.ObjectId, ref: 'MembershipPlan' },
      },
    ],
    notes: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

membershipSchema.index({ member: 1 });
membershipSchema.index({ status: 1 });
membershipSchema.index({ expiryDate: 1 });
membershipSchema.index({ member: 1, status: 1 });

module.exports = mongoose.model('Membership', membershipSchema);
