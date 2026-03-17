# 🚀 BhumiPutraSathi Server - Quick Setup Guide

## Step 1: Install PostgreSQL

### Windows:
1. Download from: https://www.postgresql.org/download/windows/
2. Run installer (default port: 5432)
3. Remember your password!

### Check Installation:
```bash
psql --version
```

## Step 2: Create Database

Open Command Prompt/PowerShell and run:
```bash
psql -U postgres
```

Then in PostgreSQL shell:
```sql
CREATE DATABASE bhumisathi;
\q
```

## Step 3: Configure Server

1. Open `server/.env` file
2. Update database password:
```
DB_PASSWORD=your_postgres_password
```

## Step 4: Install & Run

```bash
cd server
npm install
npm run dev
```

## ✅ Success Check

You should see:
```
🔄 Initializing database...
✅ Database connected successfully
✅ All tables created successfully!
✅ Database initialized successfully
🚀 Server running on port 5000
```

## 🧪 Test API

Open browser or Postman:
```
GET http://localhost:5000/
```

Should return:
```json
{
  "success": true,
  "message": "BhumiPutraSathi Server is Running",
  "version": "1.0.0"
}
```

## 🔥 Test OTP Login

### Send OTP:
```bash
POST http://localhost:5000/api/auth/send-otp
Body: { "mobile": "9876543210" }
```

### Verify OTP:
```bash
POST http://localhost:5000/api/auth/verify-otp
Body: { 
  "mobile": "9876543210", 
  "otp": "1234",
  "name": "Test Kisan"
}
```

## ⚠️ Common Issues

### Issue: "password authentication failed"
**Fix:** Update DB_PASSWORD in `.env` file

### Issue: "database does not exist"
**Fix:** Run `CREATE DATABASE bhumisathi;` in psql

### Issue: "port 5000 already in use"
**Fix:** Change PORT in `.env` file

## 📞 Need Help?
Check logs in terminal for detailed error messages.
