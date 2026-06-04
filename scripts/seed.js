require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');
const MembershipPlan = require('../src/models/MembershipPlan');
const Membership = require('../src/models/Membership');
const Attendance = require('../src/models/Attendance');
const Workout = require('../src/models/Workout');

const connectDB = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('DB Connected for seeding...');
};

const seed = async () => {
  await connectDB();

  // Clear existing data
  await Promise.all([
    User.deleteMany({}),
    MembershipPlan.deleteMany({}),
    Membership.deleteMany({}),
    Attendance.deleteMany({}),
    Workout.deleteMany({}),
  ]);
  console.log('Cleared existing data');

  // Create admin
  const admin = await User.create({
    name: 'Super Admin',
    email: 'admin@gym.com',
    password: 'Admin@123',
    role: 'admin',
    phone: '9999999999',
  });

  // Create trainers
  const trainer1 = await User.create({
    name: 'John Trainer',
    email: 'trainer1@gym.com',
    password: 'Trainer@123',
    role: 'trainer',
    phone: '8888888881',
    specializations: ['Strength Training', 'HIIT', 'Weight Loss'],
    experience: 5,
    bio: 'Certified personal trainer with 5 years experience in strength and conditioning.',
  });

  const trainer2 = await User.create({
    name: 'Sara Fitness',
    email: 'trainer2@gym.com',
    password: 'Trainer@123',
    role: 'trainer',
    phone: '8888888882',
    specializations: ['Yoga', 'Flexibility', 'Cardio'],
    experience: 3,
    bio: 'Yoga and cardio specialist helping clients achieve holistic wellness.',
  });

  // Create members
  const member1 = await User.create({
    name: 'Alice Member',
    email: 'member1@gym.com',
    password: 'Member@123',
    role: 'member',
    phone: '7777777771',
    gender: 'female',
    assignedTrainer: trainer1._id,
  });

  const member2 = await User.create({
    name: 'Bob Fitness',
    email: 'member2@gym.com',
    password: 'Member@123',
    role: 'member',
    phone: '7777777772',
    gender: 'male',
    assignedTrainer: trainer2._id,
  });

  const member3 = await User.create({
    name: 'Charlie Active',
    email: 'member3@gym.com',
    password: 'Member@123',
    role: 'member',
    phone: '7777777773',
    gender: 'male',
    assignedTrainer: trainer1._id,
  });

  console.log('Users created');

  // Create plans
  const basicPlan = await MembershipPlan.create({
    planName: 'Basic',
    price: { amount: 29.99, currency: 'USD', billingCycle: 'monthly' },
    duration: { value: 1, unit: 'months' },
    features: ['Gym Access (6AM-10PM)', 'Locker Room', 'Basic Equipment'],
    status: 'active',
    description: 'Perfect for beginners',
    createdBy: admin._id,
  });

  const premiumPlan = await MembershipPlan.create({
    planName: 'Premium',
    price: { amount: 59.99, currency: 'USD', billingCycle: 'monthly' },
    duration: { value: 1, unit: 'months' },
    features: ['24/7 Gym Access', 'Personal Trainer (2x/week)', 'Group Classes', 'Nutrition Consultation', 'Locker Room'],
    status: 'active',
    description: 'Comprehensive fitness package',
    createdBy: admin._id,
  });

  const annualPlan = await MembershipPlan.create({
    planName: 'Annual Elite',
    price: { amount: 499.99, currency: 'USD', billingCycle: 'yearly' },
    duration: { value: 1, unit: 'years' },
    features: ['24/7 Gym Access', 'Unlimited Personal Training', 'All Classes', 'Nutrition Plan', 'Body Composition Analysis', 'Guest Passes (4/month)'],
    status: 'active',
    description: 'Best value - save 30% vs monthly',
    createdBy: admin._id,
  });

  console.log('Plans created');

  // Create memberships for members
  const expiryDate1 = new Date();
  expiryDate1.setMonth(expiryDate1.getMonth() + 1);

  await Membership.create({
    member: member1._id,
    plan: premiumPlan._id,
    startDate: new Date(),
    expiryDate: expiryDate1,
    amountPaid: 59.99,
    paymentStatus: 'paid',
    transactionId: 'TXN001',
  });

  await Membership.create({
    member: member2._id,
    plan: basicPlan._id,
    startDate: new Date(),
    expiryDate: expiryDate1,
    amountPaid: 29.99,
    paymentStatus: 'paid',
    transactionId: 'TXN002',
  });

  console.log('Memberships created');

  // Create some attendance records
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  await Attendance.create({
    member: member1._id,
    date: today,
    checkIn: new Date(),
    status: 'present',
  });

  console.log('Attendance created');

  // Create a workout plan
  await Workout.create({
    title: 'Full Body Strength Program',
    description: 'A comprehensive full-body workout for beginners',
    trainer: trainer1._id,
    member: member1._id,
    difficultyLevel: 'beginner',
    category: 'strength',
    exercises: [
      { name: 'Squats', sets: 3, reps: 12, restTime: 60, notes: 'Keep back straight' },
      { name: 'Push-ups', sets: 3, reps: 10, restTime: 45 },
      { name: 'Dumbbell Rows', sets: 3, reps: 12, weight: 10, restTime: 60 },
      { name: 'Plank', sets: 3, duration: 30, restTime: 45, notes: 'Hold for 30 seconds' },
    ],
    schedule: {
      days: ['Monday', 'Wednesday', 'Friday'],
      startTime: '09:00',
      endTime: '10:00',
    },
    goals: ['Build strength', 'Improve posture', 'Increase muscle tone'],
  });

  console.log('Workout created');
  console.log('\n✅ Seeding complete!\n');
  console.log('📋 Test Credentials:');
  console.log('  Admin:   admin@gym.com     / Admin@123');
  console.log('  Trainer: trainer1@gym.com  / Trainer@123');
  console.log('  Trainer: trainer2@gym.com  / Trainer@123');
  console.log('  Member:  member1@gym.com   / Member@123');
  console.log('  Member:  member2@gym.com   / Member@123');
  console.log('  Member:  member3@gym.com   / Member@123\n');

  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
