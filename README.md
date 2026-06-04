# 🏋️ Gym Membership Management System

A secure, scalable backend system for managing gym memberships, trainers, attendance, and subscriptions — built with **Node.js**, **Express.js**, **MongoDB**, and **JWT authentication**.

---

## 📋 Table of Contents
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Role-Based Access Control](#role-based-access-control)
- [Database Schema](#database-schema)

---

## ✅ Features

### Authentication Module
- User Registration & Login
- JWT Access Token (15m) + Refresh Token (7d) rotation
- Password hashing with bcrypt (salt rounds: 12)
- Role-based authorization (Admin / Trainer / Member)
- Multi-device session management (max 5 refresh tokens)

### Membership Module
- Subscribe to membership plans
- Renew existing memberships
- View subscription status & expiry
- Full renewal history tracking
- Admin management of plans

### Trainer & Workout Module
- Trainer-member assignment (by admin)
- Create/update/delete workout plans
- Exercises array with sets, reps, weight, duration
- Workout schedules with days and times
- Difficulty levels: beginner → elite

### Attendance Module
- Daily check-in / check-out
- Automatic duration tracking
- One entry per member per day (enforced via compound index)
- Expired members cannot check in
- Monthly attendance reports
- Active member tracking

### Admin Module
- Full user management (CRUD)
- Block / Unblock users
- Dashboard analytics
- Subscription & attendance reports (aggregation pipelines)
- Create additional admin accounts

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js |
| Framework | Express.js |
| Database | MongoDB + Mongoose |
| Authentication | JWT (jsonwebtoken) |
| Password Hashing | bcryptjs |
| Validation | express-validator |
| HTTP Logging | morgan |
| CORS | cors |

---

## 📁 Project Structure

```
gym-backend/
├── src/
│   ├── config/
│   │   └── db.js                    # MongoDB connection
│   ├── controllers/
│   │   ├── auth.controller.js       # Register, login, refresh, logout
│   │   ├── membership.controller.js # Plans, subscriptions, renewals
│   │   ├── trainer.controller.js    # Trainer/workout management
│   │   ├── attendance.controller.js # Check-in/out, reports
│   │   └── admin.controller.js      # Admin CRUD, dashboard, reports
│   ├── middleware/
│   │   ├── auth.js                  # JWT authenticate + authorize
│   │   └── validate.js              # express-validator error handler
│   ├── models/
│   │   ├── User.js                  # Users (admin/trainer/member)
│   │   ├── MembershipPlan.js        # Plan templates
│   │   ├── Membership.js            # Member subscriptions
│   │   ├── Workout.js               # Workout plans
│   │   └── Attendance.js            # Daily attendance
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── membership.routes.js
│   │   ├── trainer.routes.js
│   │   ├── attendance.routes.js
│   │   └── admin.routes.js
│   ├── validators/
│   │   ├── auth.validator.js
│   │   ├── membership.validator.js
│   │   └── workout.validator.js
│   ├── utils/
│   │   ├── jwt.js                   # Token generation/verification
│   │   └── response.js              # Standardized API responses + pagination
│   ├── app.js                       # Express app setup
│   └── server.js                    # Entry point
├── scripts/
│   └── seed.js                      # Seed database with test data
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)

### Installation

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd gym-backend

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secrets

# 4. (Optional) Seed the database
npm run seed

# 5. Start the server
npm run dev      # development (nodemon)
npm start        # production
```

---

## 🔧 Environment Variables

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/gym_management
JWT_SECRET=your_super_secret_jwt_key_here
JWT_REFRESH_SECRET=your_super_secret_refresh_key_here
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
NODE_ENV=development
```

---

## 👥 Seed Credentials

After running `npm run seed`:

| Role    | Email                | Password     |
|---------|----------------------|--------------|
| Admin   | admin@gym.com        | Admin@123    |
| Trainer | trainer1@gym.com     | Trainer@123  |
| Trainer | trainer2@gym.com     | Trainer@123  |
| Member  | member1@gym.com      | Member@123   |
| Member  | member2@gym.com      | Member@123   |
| Member  | member3@gym.com      | Member@123   |

---

## 🔐 Role-Based Access Control

| Endpoint Group         | Admin | Trainer | Member |
|------------------------|-------|---------|--------|
| Auth (register/login)  | ✅    | ✅      | ✅     |
| View membership plans  | ✅    | ✅      | ✅     |
| Create/edit plans      | ✅    | ❌      | ❌     |
| Subscribe to plan      | ❌    | ❌      | ✅     |
| Renew membership       | ❌    | ❌      | ✅     |
| Assign trainer         | ✅    | ❌      | ❌     |
| Create workouts        | ✅    | ✅      | ❌     |
| View workouts          | ✅    | ✅      | ✅*    |
| Check-in/out           | ❌    | ❌      | ✅     |
| View all attendance    | ✅    | ✅      | ❌     |
| Block/unblock users    | ✅    | ❌      | ❌     |
| Dashboard & reports    | ✅    | ❌      | ❌     |

*Members see only their own workouts

---

## 📡 API Reference

### Base URL: `http://localhost:5000/api`

All protected routes require: `Authorization: Bearer <accessToken>`

---

### 🔑 Authentication  `/api/auth`

| Method | Endpoint            | Auth | Description                  |
|--------|---------------------|------|------------------------------|
| POST   | /register           | ❌   | Register new user            |
| POST   | /login              | ❌   | Login, get tokens            |
| POST   | /refresh            | ❌   | Refresh access token         |
| POST   | /logout             | ✅   | Logout (revoke refresh token)|
| GET    | /me                 | ✅   | Get own profile              |
| PUT    | /profile            | ✅   | Update own profile           |
| PUT    | /change-password    | ✅   | Change password              |

**Register body:**
```json
{
  "name": "Alice",
  "email": "alice@example.com",
  "password": "Alice@123",
  "role": "member",
  "phone": "9876543210"
}
```

**Login response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": { "_id": "...", "name": "Alice", "email": "...", "role": "member" },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

### 💳 Membership  `/api/membership`

| Method | Endpoint          | Role         | Description               |
|--------|-------------------|--------------|---------------------------|
| GET    | /plans            | All          | List all plans            |
| GET    | /plans/:id        | All          | Get plan details          |
| POST   | /plans            | Admin        | Create plan               |
| PUT    | /plans/:id        | Admin        | Update plan               |
| DELETE | /plans/:id        | Admin        | Discontinue plan          |
| GET    | /my               | Member       | My memberships            |
| POST   | /subscribe        | Member       | Subscribe to a plan       |
| POST   | /:id/renew        | Member       | Renew membership          |
| PUT    | /:id/cancel       | Member/Admin | Cancel membership         |
| GET    | /                 | Admin        | All memberships           |

**Subscribe body:**
```json
{
  "planId": "64abc123...",
  "paymentStatus": "paid",
  "transactionId": "TXN_20240601_001"
}
```

---

### 🏃 Trainer & Workouts  `/api/trainer`

| Method | Endpoint          | Role           | Description               |
|--------|-------------------|----------------|---------------------------|
| GET    | /members          | Trainer        | My assigned members       |
| POST   | /assign-member    | Admin          | Assign trainer to member  |
| POST   | /workouts         | Trainer/Admin  | Create workout plan       |
| GET    | /workouts         | Trainer/Admin  | List workout plans        |
| GET    | /workouts/:id     | All            | Get workout details       |
| PUT    | /workouts/:id     | Trainer/Admin  | Update workout            |
| DELETE | /workouts/:id     | Trainer/Admin  | Delete workout            |
| GET    | /my-workouts      | Member         | My workout plans          |

**Create workout body:**
```json
{
  "title": "Full Body Strength",
  "memberId": "64abc456...",
  "difficultyLevel": "intermediate",
  "category": "strength",
  "exercises": [
    { "name": "Squats", "sets": 4, "reps": 12, "weight": 60, "restTime": 90 },
    { "name": "Bench Press", "sets": 3, "reps": 10, "weight": 80, "restTime": 90 }
  ],
  "schedule": {
    "days": ["Monday", "Wednesday", "Friday"],
    "startTime": "07:00",
    "endTime": "08:30"
  },
  "goals": ["Build muscle", "Increase strength"]
}
```

---

### 📅 Attendance  `/api/attendance`

| Method | Endpoint              | Role           | Description               |
|--------|-----------------------|----------------|---------------------------|
| POST   | /checkin              | Member         | Mark check-in             |
| POST   | /checkout             | Member         | Mark check-out            |
| GET    | /history              | Member         | Own attendance history    |
| GET    | /monthly-report       | All            | Monthly attendance report |
| GET    | /today                | Admin/Trainer  | Today's attendance        |
| GET    | /active               | Admin/Trainer  | Currently checked-in      |
| GET    | /member/:memberId     | Admin/Trainer  | Member's attendance       |

**Query params for monthly-report:** `?year=2024&month=6`
**Query params for history:** `?startDate=2024-01-01&endDate=2024-06-30&page=1&limit=20`

---

### 👮 Admin  `/api/admin`

| Method | Endpoint                     | Role  | Description             |
|--------|------------------------------|-------|-------------------------|
| GET    | /dashboard                   | Admin | Analytics overview      |
| GET    | /users                       | Admin | All users (with filter) |
| GET    | /users/:id                   | Admin | User details            |
| PUT    | /users/:id                   | Admin | Update user             |
| PUT    | /users/:id/block             | Admin | Block user              |
| PUT    | /users/:id/unblock           | Admin | Unblock user            |
| POST   | /create-admin                | Admin | Create admin account    |
| GET    | /trainers                    | Admin | All trainers + counts   |
| GET    | /reports/subscriptions       | Admin | Subscription analytics  |
| GET    | /reports/attendance          | Admin | Attendance analytics    |

**Query params for /users:** `?role=member&isBlocked=false&search=alice&page=1&limit=10`
**Query params for /reports/attendance:** `?year=2024&month=6`

---

## 🗃 Database Schema

### User
```
_id, name, email, password(hashed), role(admin|trainer|member),
phone, dateOfBirth, gender, address{}, profileImage,
isBlocked, isActive, refreshTokens[],
assignedTrainer(ref), specializations[], experience, bio
```

### MembershipPlan
```
_id, planName, price{amount, currency, billingCycle},
duration{value, unit}, features[], status(active|inactive|discontinued),
maxMembers, description, createdBy(ref)
```

### Membership
```
_id, member(ref), plan(ref), status(active|expired|cancelled|pending|suspended),
startDate, expiryDate, renewalDate, paymentStatus, amountPaid,
transactionId, renewalHistory[], notes
```

### Workout
```
_id, title, description, trainer(ref), member(ref),
exercises[{name, sets, reps, duration, restTime, weight, notes}],
schedule{days[], startTime, endTime, startDate, endDate},
difficultyLevel(beginner|intermediate|advanced|elite),
category, status, goals[], notes
```

### Attendance
```
_id, member(ref), date(Date), checkIn, checkOut,
duration(minutes), status(present|checked-out), notes
[Unique index: member + date]
```

---

## 📊 Database Features Used

- **Arrays**: features[], exercises[], refreshTokens[], goals[], renewalHistory[]
- **Nested Objects**: price{}, duration{}, schedule{}, address{}
- **ObjectId References**: member→User, plan→MembershipPlan, trainer→User
- **Aggregation Pipelines**: Dashboard analytics, subscription & attendance reports
- **Pagination**: All list endpoints support `?page=&limit=`
- **Indexing**: All frequently queried fields (email, role, status, date, member+date)
- **Compound Unique Index**: Attendance (member + date) prevents duplicate entries

---

## 📝 Standardized API Response

```json
{
  "success": true,
  "message": "Description",
  "data": { ... },
  "meta": {
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

Error response:
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "Invalid email format" }]
}
```
