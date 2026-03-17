# BhumiPutraSathi Server

## Setup Instructions

### 1. Install PostgreSQL
Download and install PostgreSQL from: https://www.postgresql.org/download/

### 2. Create Database
```sql
CREATE DATABASE bhumisathi;
```

### 3. Configure Environment
Copy `.env.example` to `.env` and update with your credentials:
```bash
DB_HOST=localhost
DB_PORT=5432
DB_NAME=bhumisathi
DB_USER=postgres
DB_PASSWORD=your_password
```

### 4. Install Dependencies
```bash
npm install
```

### 5. Start Server
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

The server will automatically create all required database tables on first run.

## API Endpoints

### Authentication
- `POST /api/auth/send-otp` - Send OTP to mobile
- `POST /api/auth/verify-otp` - Verify OTP and login
- `GET /api/auth/profile` - Get user profile (protected)
- `PUT /api/auth/profile` - Update profile (protected)

### Chat
- Coming soon...

### Mandi
- Coming soon...

## Database Schema
All tables are created automatically on server start:
- users
- farmers
- doctors
- crops
- diseases
- disease_detections
- consultations
- messages
- posts
- comments
- post_likes
- training_content
- mandi_prices
- weather_alerts
- otps
- notifications
