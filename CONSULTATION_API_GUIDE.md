# 👨‍⚕️ Consultation System API Guide

## Overview
Complete doctor consultation system with appointment booking, chat, and prescription management.

---

## 🔐 Authentication Required
All APIs need JWT token in header:
```
Authorization: Bearer YOUR_JWT_TOKEN
```

---

## 📋 API Endpoints

### 1. Book Consultation (Farmer)
```http
POST /api/consultations/book
Authorization: Bearer <token>
Content-Type: application/json

{
  "doctor_id": 2,
  "consultation_type": "chat",
  "scheduled_at": "2024-12-20T10:00:00Z",
  "notes": "Mere fasal mein rog hai"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Consultation booked successfully",
  "consultation": {
    "id": 1,
    "farmer_id": 1,
    "doctor_id": 2,
    "consultation_type": "chat",
    "status": "pending",
    "fee": 100
  }
}
```

---

### 2. Get My Consultations (Farmer)
```http
GET /api/consultations/my-consultations
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "consultations": [
    {
      "id": 1,
      "doctor_name": "Dr. Rajesh Verma",
      "specialization": "Plant Pathologist",
      "status": "completed",
      "scheduled_at": "2024-12-19T10:00:00Z"
    }
  ]
}
```

---

### 3. Get Doctor's Consultations
```http
GET /api/consultations/doctor/consultations?status=pending
Authorization: Bearer <doctor_token>
```

**Query Params:**
- `status` (optional): pending, ongoing, completed, cancelled

**Response:**
```json
{
  "success": true,
  "consultations": [
    {
      "id": 1,
      "farmer_name": "Ramesh Kumar",
      "farmer_mobile": "9876543210",
      "farmer_location": "Rampur, UP",
      "status": "pending",
      "scheduled_at": "2024-12-20T10:00:00Z"
    }
  ]
}
```

---

### 4. Get Today's Consultations (Doctor)
```http
GET /api/consultations/doctor/today
Authorization: Bearer <doctor_token>
```

**Response:**
```json
{
  "success": true,
  "consultations": [...],
  "count": 3
}
```

---

### 5. Get Consultation Details
```http
GET /api/consultations/:id
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "consultation": {
    "id": 1,
    "farmer_name": "Ramesh Kumar",
    "doctor_name": "Dr. Rajesh Verma",
    "specialization": "Plant Pathologist",
    "status": "ongoing",
    "notes": "Fasal mein rog hai",
    "prescription": null
  },
  "messages": [
    {
      "id": 1,
      "sender_name": "Ramesh Kumar",
      "sender_role": "farmer",
      "content": "Mere dhan ki patti pili ho rahi hai",
      "created_at": "2024-12-19T10:05:00Z"
    }
  ]
}
```

---

### 6. Update Consultation Status (Doctor)
```http
PUT /api/consultations/:id/status
Authorization: Bearer <doctor_token>
Content-Type: application/json

{
  "status": "ongoing",
  "notes": "Started consultation"
}
```

**Status Options:**
- `pending` → `ongoing` → `completed`
- `cancelled`

---

### 7. Add Prescription (Doctor)
```http
POST /api/consultations/:id/prescription
Authorization: Bearer <doctor_token>
Content-Type: application/json

{
  "prescription": "1. Mancozeb 75% WP - 2.5g/litre\n2. Spray every 7 days\n3. Avoid overwatering"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Prescription added",
  "consultation": {
    "id": 1,
    "status": "completed",
    "prescription": "..."
  }
}
```

---

### 8. Send Message
```http
POST /api/consultations/:consultation_id/messages
Authorization: Bearer <token>
Content-Type: application/json

{
  "content": "Kya main abhi spray kar sakta hoon?",
  "message_type": "text"
}
```

**Message Types:**
- `text` - Text message
- `image` - Image with URL
- `audio` - Audio message
- `video` - Video message

---

### 9. Get Messages
```http
GET /api/consultations/:consultation_id/messages
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "messages": [
    {
      "id": 1,
      "sender_name": "Ramesh Kumar",
      "sender_role": "farmer",
      "message_type": "text",
      "content": "Mere fasal mein rog hai",
      "is_read": true,
      "created_at": "2024-12-19T10:05:00Z"
    },
    {
      "id": 2,
      "sender_name": "Dr. Rajesh Verma",
      "sender_role": "doctor",
      "content": "Photo bhejiye, main dekh kar batata hoon",
      "is_read": true,
      "created_at": "2024-12-19T10:06:00Z"
    }
  ]
}
```

---

## 🔄 Complete Workflow

### Farmer Side:
1. **Book Consultation**
   ```
   POST /api/consultations/book
   ```

2. **View Consultations**
   ```
   GET /api/consultations/my-consultations
   ```

3. **Open Consultation**
   ```
   GET /api/consultations/:id
   ```

4. **Chat with Doctor**
   ```
   POST /api/consultations/:id/messages
   GET /api/consultations/:id/messages
   ```

5. **Get Prescription**
   - Doctor adds prescription
   - Farmer sees in consultation details

### Doctor Side:
1. **View Today's Appointments**
   ```
   GET /api/consultations/doctor/today
   ```

2. **View All Consultations**
   ```
   GET /api/consultations/doctor/consultations
   ```

3. **Start Consultation**
   ```
   PUT /api/consultations/:id/status
   Body: {"status": "ongoing"}
   ```

4. **Chat with Farmer**
   ```
   POST /api/consultations/:id/messages
   GET /api/consultations/:id/messages
   ```

5. **Add Prescription & Complete**
   ```
   POST /api/consultations/:id/prescription
   ```

---

## 🧪 Testing Scenarios

### Scenario 1: Complete Consultation Flow

**Step 1:** Farmer books consultation
```bash
POST /api/consultations/book
{
  "doctor_id": 2,
  "consultation_type": "chat",
  "notes": "Fasal mein rog hai"
}
```

**Step 2:** Doctor sees new consultation
```bash
GET /api/consultations/doctor/consultations?status=pending
```

**Step 3:** Doctor starts consultation
```bash
PUT /api/consultations/1/status
{"status": "ongoing"}
```

**Step 4:** Chat exchange
```bash
# Farmer sends message
POST /api/consultations/1/messages
{"content": "Patti pili ho rahi hai"}

# Doctor replies
POST /api/consultations/1/messages
{"content": "Photo bhejiye"}
```

**Step 5:** Doctor adds prescription
```bash
POST /api/consultations/1/prescription
{
  "prescription": "Mancozeb spray - 2.5g/litre"
}
```

---

## 📱 Frontend Integration

### Farmer App:
- **Doctor List** → Click "Chat" → Book consultation
- **My Consultations** → View history
- **Chat Screen** → Real-time messaging

### Doctor App:
- **Dashboard** → Today's appointments
- **Consultation Detail** → Chat + Add prescription
- **History** → Past consultations

---

## ✅ Success Indicators

- [x] Consultation booking working
- [x] Status updates working
- [x] Chat messages saving
- [x] Prescription system working
- [x] Role-based access control
- [x] Message read status tracking

---

**Status:** ✅ CONSULTATION SYSTEM READY

Test karo aur feedback do! 🚀
