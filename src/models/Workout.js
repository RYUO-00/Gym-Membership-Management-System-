const mongoose = require('mongoose');

const workoutSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Workout title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    trainer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    exercises: [
      {
        name: { type: String, required: true },
        sets: { type: Number, min: 1 },
        reps: { type: Number, min: 1 },
        duration: { type: Number }, // in seconds
        restTime: { type: Number }, // in seconds
        weight: { type: Number }, // in kg
        notes: { type: String },
      },
    ],
    schedule: {
      days: [
        {
          type: String,
          enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        },
      ],
      startTime: { type: String }, // "HH:MM" format
      endTime: { type: String },
      startDate: { type: Date },
      endDate: { type: Date },
    },
    difficultyLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'elite'],
      required: true,
    },
    category: {
      type: String,
      enum: ['strength', 'cardio', 'flexibility', 'hiit', 'yoga', 'crossfit', 'custom'],
      default: 'custom',
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'paused', 'cancelled'],
      default: 'active',
    },
    goals: [String],
    notes: {
      type: String,
    },
  },
  { timestamps: true }
);

workoutSchema.index({ trainer: 1 });
workoutSchema.index({ member: 1 });
workoutSchema.index({ status: 1 });

module.exports = mongoose.model('Workout', workoutSchema);
