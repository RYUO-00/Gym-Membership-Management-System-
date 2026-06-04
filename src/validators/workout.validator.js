const { body } = require('express-validator');

const createWorkoutValidator = [
  body('title').trim().notEmpty().withMessage('Workout title is required'),
  body('memberId').notEmpty().withMessage('Member ID is required').isMongoId().withMessage('Invalid member ID'),
  body('difficultyLevel')
    .notEmpty().withMessage('Difficulty level is required')
    .isIn(['beginner', 'intermediate', 'advanced', 'elite']).withMessage('Invalid difficulty level'),
  body('exercises').isArray({ min: 1 }).withMessage('At least one exercise is required'),
  body('exercises.*.name').notEmpty().withMessage('Exercise name is required'),
  body('exercises.*.sets').optional().isInt({ min: 1 }).withMessage('Sets must be positive integer'),
  body('exercises.*.reps').optional().isInt({ min: 1 }).withMessage('Reps must be positive integer'),
  body('schedule.days')
    .optional()
    .isArray().withMessage('Days must be an array')
    .custom((days) => {
      const valid = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      return days.every((d) => valid.includes(d));
    }).withMessage('Invalid day in schedule'),
  body('category')
    .optional()
    .isIn(['strength', 'cardio', 'flexibility', 'hiit', 'yoga', 'crossfit', 'custom'])
    .withMessage('Invalid category'),
];

const updateWorkoutValidator = [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
  body('difficultyLevel')
    .optional()
    .isIn(['beginner', 'intermediate', 'advanced', 'elite']).withMessage('Invalid difficulty level'),
  body('status')
    .optional()
    .isIn(['active', 'completed', 'paused', 'cancelled']).withMessage('Invalid status'),
];

module.exports = { createWorkoutValidator, updateWorkoutValidator };
