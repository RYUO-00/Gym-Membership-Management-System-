const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');
const { createWorkoutValidator, updateWorkoutValidator } = require('../validators/workout.validator');
const {
  getAssignedMembers, assignTrainer,
  createWorkout, getTrainerWorkouts, getWorkout, updateWorkout, deleteWorkout,
  getMemberWorkouts,
} = require('../controllers/trainer.controller');

// Trainer routes
router.get('/members', authenticate, authorize('trainer'), getAssignedMembers);
router.post('/assign-member', authenticate, authorize('admin'), assignTrainer);

// Workout routes (trainer)
router.post('/workouts', authenticate, authorize('trainer', 'admin'), createWorkoutValidator, handleValidationErrors, createWorkout);
router.get('/workouts', authenticate, authorize('trainer', 'admin'), getTrainerWorkouts);
router.get('/workouts/:id', authenticate, getWorkout);
router.put('/workouts/:id', authenticate, authorize('trainer', 'admin'), updateWorkoutValidator, handleValidationErrors, updateWorkout);
router.delete('/workouts/:id', authenticate, authorize('trainer', 'admin'), deleteWorkout);

// Member's own workouts
router.get('/my-workouts', authenticate, authorize('member'), getMemberWorkouts);

module.exports = router;
