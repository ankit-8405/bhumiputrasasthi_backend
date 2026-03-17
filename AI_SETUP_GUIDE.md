# 🤖 AI Agent Setup Guide - BhumiPutraSathi

## Overview
Tumhara AI agent ab **3 modes** mein kaam kar sakta hai:

1. **Mock Mode** (Default) - No API key needed, demo responses
2. **Gemini AI** (Free) - Google's free AI API
3. **OpenAI** (Paid) - GPT-3.5/4 for advanced features

## Current Status: ✅ WORKING (Mock Mode)

Abhi tumhara AI agent **mock mode** mein kaam kar raha hai. Matlab:
- ❌ API key ki zaroorat nahi
- ✅ Instant responses
- ✅ Demo/testing ke liye perfect
- ✅ All features working

## Test Karo (Without API Key)

### 1. Start Server
```bash
cd server
npm run dev
```

### 2. Test AI Chat API
Open Postman or browser:

**Endpoint:** `POST http://localhost:5000/api/ai/chat`

**Body:**
```json
{
  "message": "Mere dhan ki patti pili ho rahi hai",
  "context": {
    "location": "Rampur, UP",
    "crop": "Dhan"
  }
}
```

**Response:**
```json
{
  "success": true,
  "response": {
    "message": "Lagta hai aapki fasal mein Patti Rog hai...",
    "severity": "high",
    "category": "crop",
    "recommendations": ["Prabhavit pattiyon ko tod kar jala dein", ...],
    "medicines": [{"name": "Mancozeb 75% WP", "dose": "2.5g/litre"}],
    "doctorRequired": true
  }
}
```

### 3. Test Different Queries

**Crop Disease:**
```json
{"message": "Fasal mein kida laga hai"}
```

**Animal Health:**
```json
{"message": "Gaay ko bukhar hai"}
```

**Poultry:**
```json
{"message": "Murgiyan mar rahi hain"}
```

**Fish Farming:**
```json
{"message": "Machhli pond mein oxygen kam hai"}
```

**Weather:**
```json
{"message": "Kal barish hogi kya?"}
```

**Soil:**
```json
{"message": "Mitti testing kaise karein"}
```

## 🚀 Upgrade to Real AI (Optional)

### Option 1: Gemini AI (FREE - Recommended)

1. **Get API Key:**
   - Visit: https://makersuite.google.com/app/apikey
   - Click "Create API Key"
   - Copy the key

2. **Add to .env:**
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

3. **Restart Server:**
```bash
npm run dev
```

**Benefits:**
- ✅ Free (60 requests/minute)
- ✅ Smart responses
- ✅ Image analysis support
- ✅ Hindi language support

### Option 2: OpenAI (PAID)

1. **Get API Key:**
   - Visit: https://platform.openai.com/api-keys
   - Create account ($5 minimum)
   - Generate API key

2. **Add to .env:**
```env
OPENAI_API_KEY=sk-your_openai_key_here
```

**Benefits:**
- ✅ Most accurate
- ✅ Better Hindi understanding
- ❌ Costs money (~$0.002 per request)

## 🎯 AI Features Available

### 1. Text Chat ✅
```
POST /api/ai/chat
Body: { "message": "your query" }
```

### 2. Image Analysis ✅
```
POST /api/ai/analyze-image
Body: FormData with image file
```

### 3. Daily Planner ✅
```
GET /api/ai/daily-plan
Headers: Authorization: Bearer <token>
```

### 4. Emergency Alert ✅
```
POST /api/ai/emergency
Body: { "alertType": "flood", "description": "..." }
```

## 📱 Frontend Integration

Your Chat page (`client/src/pages/Chat.jsx`) is already connected!

**Test from Frontend:**
1. Start client: `cd client && npm run dev`
2. Open: http://localhost:5173
3. Go to Chat page
4. Type: "Mere fasal mein rog hai"
5. See AI response!

## 🔥 Smart Features

### Auto-Detection
AI automatically detects:
- Crop diseases (fasal rog)
- Animal health issues (pashu)
- Poultry problems (murga)
- Fish farming (machhli)
- Weather queries (mausam)
- Soil issues (mitti)

### Response Types
- **Text:** Simple answers
- **Diagnosis:** Disease detection with medicines
- **Emergency:** Critical alerts
- **Planner:** Daily task suggestions

## 🧪 Testing Checklist

- [ ] Server running on port 5000
- [ ] POST /api/ai/chat returns response
- [ ] Frontend chat page working
- [ ] Different query types tested
- [ ] Mock responses are relevant
- [ ] (Optional) Gemini API key added
- [ ] (Optional) Image upload tested

## ⚠️ Common Issues

### Issue: "AI service error"
**Fix:** Check server logs, ensure server is running

### Issue: "Invalid API key"
**Fix:** Remove API key from .env, use mock mode

### Issue: "Timeout"
**Fix:** Gemini/OpenAI might be slow, increase timeout or use mock

## 🎓 Next Steps

1. ✅ Test mock AI (working now)
2. 🔄 Add Gemini API key (optional, free)
3. 🔄 Implement voice input (Web Speech API)
4. 🔄 Add image analysis to RogDetector page
5. 🔄 Create daily planner page

## 💡 Pro Tips

- Mock mode is perfect for demo/presentation
- Gemini is best for production (free + good)
- OpenAI only if you need best accuracy
- All features work without API keys!

---

**Current Status:** ✅ AI Agent is READY and WORKING!

Test karo aur batao kya chahiye! 🚀
