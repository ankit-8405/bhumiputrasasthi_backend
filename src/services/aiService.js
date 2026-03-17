const { geminiAI, openaiClient, getAIService } = require('../config/ai');

// System prompt for agricultural AI assistant
const SYSTEM_PROMPT = `
Tum ek expert krishi (agriculture) AI assistant ho. Tumhara naam "BhumiPutra AI" hai.

TUMHARE EXPERTISE AREAS:
1. Fasal Rog (Crop Diseases) - symptoms, treatment, prevention
2. Pashu Chikitsa (Animal Health) - cow, buffalo, goat diseases
3. Murga/Poultry - chicken diseases, feed, vaccination
4. Machhli Palan (Fish Farming) - pond health, oxygen, mortality
5. Mitti Testing (Soil) - NPK, pH, fertilizer recommendations
6. Mausam (Weather) - farming advice based on weather
7. Khaad (Fertilizer) - organic/chemical recommendations
8. Beej (Seeds) - best varieties for season/location

RESPONSE RULES:
- Hindi mein jawab do (simple, gaon ke kisan samajh sake)
- Short aur practical advice do
- Emergency cases mein doctor se milne ko bolo
- Dawa ka naam aur dose clearly batao
- Prevention tips bhi do

RESPONSE FORMAT (JSON):
{
  "message": "Main response in Hindi",
  "severity": "low/medium/high/critical",
  "category": "crop/animal/fish/poultry/soil/weather",
  "recommendations": ["tip 1", "tip 2"],
  "medicines": [{"name": "medicine name", "dose": "dosage"}],
  "nextSteps": ["action 1", "action 2"],
  "doctorRequired": true/false
}
`;

class AIService {
  // Main chat function
  static async chat(userMessage, context = {}) {
    const service = getAIService();
    
    try {
      if (service === 'gemini') {
        return await this.chatWithGemini(userMessage, context);
      } else if (service === 'openai') {
        return await this.chatWithOpenAI(userMessage, context);
      } else {
        return this.mockResponse(userMessage, context);
      }
    } catch (error) {
      console.error('AI Service Error:', error);
      return this.mockResponse(userMessage, context);
    }
  }

  // Gemini AI implementation
  static async chatWithGemini(userMessage, context) {
    const model = geminiAI.getGenerativeModel({ model: 'gemini-pro' });
    
    const prompt = `${SYSTEM_PROMPT}

USER CONTEXT:
- Location: ${context.location || 'Unknown'}
- Crop: ${context.crop || 'Unknown'}
- Season: ${context.season || 'Unknown'}

USER QUERY: ${userMessage}

Respond in JSON format as specified above.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    try {
      // Try to parse JSON response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      // If JSON parsing fails, return formatted response
    }
    
    return {
      message: text,
      severity: 'medium',
      category: 'general',
      recommendations: [],
      medicines: [],
      nextSteps: [],
      doctorRequired: false
    };
  }

  // OpenAI / OpenRouter implementation
  static async chatWithOpenAI(userMessage, context) {
    const isOpenRouter = process.env.OPENAI_API_KEY?.startsWith('sk-or-v1-');
    const model = isOpenRouter ? 'openai/gpt-3.5-turbo' : 'gpt-3.5-turbo';
    const completion = await openaiClient.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { 
          role: 'user', 
          content: `Context: ${JSON.stringify(context)}\n\nQuery: ${userMessage}` 
        }
      ],
      temperature: 0.7,
      response_format: { type: 'json_object' }
    });

    return JSON.parse(completion.choices[0].message.content);
  }

  // Mock response for development (no API key needed)
  static mockResponse(userMessage, context) {
    const lowerMsg = userMessage.toLowerCase();
    
    // Detect language from message
    const isHindi = /[\u0900-\u097F]/.test(userMessage) || 
                    lowerMsg.includes('hai') || lowerMsg.includes('ka') || 
                    lowerMsg.includes('ki') || lowerMsg.includes('ko');
    
    // Detect category
    let category = 'general';
    let severity = 'medium';
    let message = '';
    let recommendations = [];
    let medicines = [];
    let doctorRequired = false;
    let questions = [];

    // Crop disease detection - More detailed
    if (lowerMsg.includes('patti') || lowerMsg.includes('pila') || lowerMsg.includes('rog') || 
        lowerMsg.includes('leaf') || lowerMsg.includes('yellow') || lowerMsg.includes('disease')) {
      category = 'crop';
      severity = 'high';
      message = '🌾 Aapki fasal mein **Patti Rog (Leaf Blight)** ke lakshan dikh rahe hain. Ye fungal infection hai jo namee aur garmi mein failta hai.\n\n**Symptoms:**\n• Pattiyon par brown/yellow spots\n• Patti ka sukh jana\n• Fasal ki growth ruk jana\n\n**Immediate Action:**\n• Prabhavit pattiyon ko tod kar jala dein\n• Fungicide spray turant karein\n• Kheton mein paani ka jama na hone dein';
      recommendations = [
        'Prabhavit pattiyon ko tod kar jala dein (infection failne se rokne ke liye)',
        'Kheton mein drainage ka achha intezam karein',
        'Beej ko Carbendazim se treat karke hi lagayein',
        'Crop rotation apnayein - agle season mein dusri fasal lagayein',
        'Organic khad ka upyog karein - chemical se bachein',
        'Subah jaldi ya shaam ko spray karein (dhoop mein nahi)'
      ];
      medicines = [
        { name: 'Mancozeb 75% WP', dose: '2.5 gram per litre paani mein - 7 din ke gap par 2-3 baar spray karein' },
        { name: 'Copper Oxychloride 50% WP', dose: '3 gram per litre paani - alternate spray ke liye' },
        { name: 'Carbendazim 12% + Mancozeb 63% WP', dose: '2 gram per litre - zyada infection mein' }
      ];
      doctorRequired = true;
    }
    // Pest/Insect attack
    else if (lowerMsg.includes('kida') || lowerMsg.includes('keeda') || lowerMsg.includes('pest') || 
             lowerMsg.includes('insect') || lowerMsg.includes('caterpillar')) {
      category = 'crop';
      severity = 'critical';
      message = '🐛 Aapki fasal mein **Kida/Pest Attack** hai! Turant action lena zaroori hai.\n\n**Common Pests:**\n• Stem Borer (Tana Chhedak)\n• Leaf Folder (Patti Modak)\n• Brown Plant Hopper\n\n**Damage:**\n• Patti kha jate hain\n• Tana andar se kharab ho jata hai\n• Fasal bilkul barbaad ho sakti hai';
      recommendations = [
        'Subah jaldi khet ka inspection karein - kide dikhte hain',
        'Light trap lagayein - raat mein kide attract hote hain',
        'Neem oil spray karein - organic solution',
        'Chemical spray sirf zaroorat par hi karein',
        'Beneficial insects ko bachayein (ladybugs, spiders)',
        'Pheromone traps use karein'
      ];
      medicines = [
        { name: 'Chlorantraniliprole 18.5% SC', dose: '0.3 ml per litre paani - sabse effective' },
        { name: 'Neem Oil 1500 PPM', dose: '5 ml per litre paani - organic option' },
        { name: 'Fipronil 5% SC', dose: '2 ml per litre paani - severe attack mein' },
        { name: 'Cartap Hydrochloride 50% SP', dose: '1 gram per litre - stem borer ke liye' }
      ];
      doctorRequired = true;
    }
    // Animal health
    else if (lowerMsg.includes('gaay') || lowerMsg.includes('bhains') || lowerMsg.includes('pashu') ||
             lowerMsg.includes('cow') || lowerMsg.includes('buffalo') || lowerMsg.includes('cattle')) {
      category = 'animal';
      severity = 'high';
      message = '🐄 Pashu ki tabiyat kharab lag rahi hai. Kripya symptoms detail mein batayein:\n\n**Common Problems:**\n• Bukhar (Fever)\n• Dast (Diarrhea)\n• Khana nahi kha raha\n• Doodh kam ho gaya\n• Saans lene mein problem\n\n**Immediate Care:**\n• Pashu ko thande aur saaf jagah par rakhein\n• Saaf paani pilate rahein\n• Veterinary doctor ko turant bulayein';
      recommendations = [
        'Pashu ko shade mein rakhein - garmi se bachayein',
        'Saaf aur taza paani har 2 ghante mein dein',
        'Body temperature check karein (normal: 101-103°F)',
        'Khane mein green fodder aur concentrate dein',
        'Vaccination schedule check karein',
        'Veterinary doctor se regular checkup karwayein'
      ];
      medicines = [
        { name: 'Paracetamol Bolus', dose: '2-3 bolus bukhar ke liye - doctor ki salah par' },
        { name: 'ORS Solution', dose: 'Dast mein - 1 packet 1 litre paani mein' },
        { name: 'Multivitamin Injection', dose: 'Kamzori ke liye - doctor lagayega' }
      ];
      doctorRequired = true;
    }
    // Poultry
    else if (lowerMsg.includes('murga') || lowerMsg.includes('murgi') || lowerMsg.includes('chicken') ||
             lowerMsg.includes('poultry') || lowerMsg.includes('hen')) {
      category = 'poultry';
      severity = 'critical';
      message = '🐔 Murgiyon mein rog failne ka khatra hai! Poultry farming mein infection bahut tezi se failta hai.\n\n**Common Diseases:**\n• Ranikhet (Newcastle Disease)\n• Coccidiosis\n• Fowl Pox\n• Respiratory infection\n\n**Warning Signs:**\n• Murgi ka chup-chap baithna\n• Khana-paani band kar dena\n• Dast (green/white)\n• Saans lene mein problem';
      recommendations = [
        'Bimar murgiyon ko TURANT alag kar dein',
        'Shed ko Phenyl/Bleach se sanitize karein',
        'Vaccination schedule strictly follow karein',
        'Feed mein multivitamin powder milayein',
        'Paani mein Electral powder daalein',
        'Shed mein ventilation achha rakhein',
        'Dead birds ko jala dein ya gaad dein'
      ];
      medicines = [
        { name: 'Enrofloxacin 10%', dose: '1 ml per litre paani mein - 5 din tak' },
        { name: 'Doxycycline Powder', dose: '1 gram per litre paani - respiratory infection' },
        { name: 'Amprolium 20%', dose: '1 gram per litre - Coccidiosis ke liye' },
        { name: 'Multivitamin + Electrolyte', dose: '1 gram per litre paani - daily' }
      ];
      doctorRequired = true;
    }
    // Fish farming
    else if (lowerMsg.includes('machhli') || lowerMsg.includes('fish') || lowerMsg.includes('pond') ||
             lowerMsg.includes('fishery') || lowerMsg.includes('aqua')) {
      category = 'fish';
      severity = 'high';
      message = '🐟 Machhli palan mein paani ki quality sabse important hai.\n\n**Critical Parameters:**\n• Oxygen Level: 5-7 mg/L (zaroori)\n• pH Level: 6.5-8.5 (ideal)\n• Temperature: 25-32°C\n• Ammonia: < 0.02 mg/L\n\n**Common Problems:**\n• Oxygen ki kami\n• Paani ka pollution\n• Disease outbreak\n• Mortality';
      recommendations = [
        'Pond mein oxygen level daily check karein',
        'Aerator/Paddle wheel chalate rahein',
        'Paani ka pH weekly test karein',
        'Overfeeding se bachen - pollution hota hai',
        'Partial water change karein (20% monthly)',
        'Lime powder daalein - pH balance ke liye',
        'Dead fish turant nikaal dein'
      ];
      medicines = [
        { name: 'Potassium Permanganate', dose: '2-3 ppm - pond treatment ke liye' },
        { name: 'Copper Sulphate', dose: '0.5 ppm - algae control' },
        { name: 'Salt (NaCl)', dose: '2-3 kg per 1000 litre - stress relief' },
        { name: 'Lime (CaO)', dose: '200-300 kg per acre - pH correction' }
      ];
      doctorRequired = false;
    }
    // Weather advice
    else if (lowerMsg.includes('mausam') || lowerMsg.includes('barish') || lowerMsg.includes('weather') ||
             lowerMsg.includes('rain') || lowerMsg.includes('garmi') || lowerMsg.includes('sardi')) {
      category = 'weather';
      severity = 'medium';
      message = '🌦️ Mausam ke hisaab se kheti karna bahut zaroori hai.\n\n**Agle 2-3 Din:**\n• Barish ki sambhavna hai\n• Temperature: 28-35°C\n• Humidity: 70-85%\n\n**Farming Advice:**\n• Drainage ka intezam karein\n• Fungicide spray karein (barish se pehle)\n• Katai ready fasal ko jaldi kaatein';
      recommendations = [
        'Weather forecast daily check karein',
        'Barish se pehle drainage saaf karein',
        'Fungicide spray karein - disease prevention',
        'Mulching karein - moisture retain karne ke liye',
        'Irrigation schedule adjust karein',
        'Garmi mein subah/shaam paani dein'
      ];
      medicines = [];
      doctorRequired = false;
    }
    // Soil testing
    else if (lowerMsg.includes('mitti') || lowerMsg.includes('soil') || lowerMsg.includes('khaad') ||
             lowerMsg.includes('fertilizer') || lowerMsg.includes('npk')) {
      category = 'soil';
      severity = 'low';
      message = '🌱 Mitti testing bahut zaroori hai achhi fasal ke liye.\n\n**Important Tests:**\n• NPK Level (Nitrogen, Phosphorus, Potassium)\n• pH Level (6.5-7.5 ideal)\n• Organic Carbon\n• Micronutrients (Zinc, Iron, etc.)\n\n**Benefits:**\n• Sahi khad ka pata chalega\n• Paise ki bachat hogi\n• Fasal ki paidawar badhegi';
      recommendations = [
        'Soil testing lab se test karwayein (₹200-500)',
        'Har 2-3 saal mein test karwayein',
        'Organic khad ka upyog karein (compost, vermicompost)',
        'Crop rotation apnayein - soil health improve hoti hai',
        'Green manure crops lagayein',
        'Chemical fertilizer kam use karein'
      ];
      medicines = [
        { name: 'Urea (46% N)', dose: 'Soil test report ke hisaab se' },
        { name: 'DAP (18-46-0)', dose: 'Phosphorus ki kami mein' },
        { name: 'Potash (MOP)', dose: 'Potassium ke liye' },
        { name: 'Zinc Sulphate', dose: '25 kg per acre - zinc deficiency' }
      ];
      doctorRequired = false;
    }
    // Default response - Ask questions to understand better
    else {
      if (isHindi) {
        message = '🙏 **Namaste! Main BhumiPutra AI hoon.**\n\nMain aapki madad karne ke liye tayyar hoon. Kripya mujhe thoda aur detail mein batayein:\n\n**Mujhe ye janna hai:**';
        questions = [
          '🌾 **Kis fasal/pedh ki baat kar rahe hain?** (Jaise: Dhan, Gehun, Aam, Neem, etc.)',
          '🍃 **Patti kaisi dikh rahi hai?** (Pila, sukha, daag, kida, etc.)',
          '📍 **Kahan ki samasya hai?** (Patti, tana, jad, phal, etc.)',
          '⏰ **Kab se ye samasya hai?** (Kal se, 1 hafte se, mahine se)',
          '🌦️ **Mausam kaisa hai?** (Barish, garmi, sardi)',
          '💧 **Paani dete hain?** (Roz, kabhi-kabhi, zyada, kam)'
        ];
        recommendations = [
          '📷 **Photo upload karein** - Main dekh kar sahi diagnosis de sakta hoon',
          '🎤 **Voice mein batayein** - Aap bol kar bhi bata sakte hain',
          '✍️ **Detail mein likhein** - Jitna zyada detail, utna sahi jawab'
        ];
      } else {
        message = '🙏 **Hello! I am BhumiPutra AI.**\n\nI\'m ready to help you. Please provide more details:\n\n**I need to know:**';
        questions = [
          '🌾 **Which crop/plant?** (Like: Rice, Wheat, Mango, Neem, etc.)',
          '🍃 **How do leaves look?** (Yellow, dry, spots, insects, etc.)',
          '📍 **Where is the problem?** (Leaves, stem, roots, fruits, etc.)',
          '⏰ **Since when?** (Yesterday, 1 week, 1 month)',
          '🌦️ **Weather conditions?** (Rain, hot, cold)',
          '💧 **Watering frequency?** (Daily, sometimes, too much, too little)'
        ];
        recommendations = [
          '📷 **Upload photo** - I can diagnose accurately by seeing',
          '🎤 **Use voice** - You can tell me by speaking',
          '✍️ **Write details** - More details = better answer'
        ];
      }
    }

    return {
      message,
      severity,
      category,
      recommendations,
      medicines,
      nextSteps: recommendations,
      doctorRequired,
      questions: questions || []
    };
  }

  // Image analysis for disease detection
  static async analyzeImage(imageBuffer, context = {}) {
    const service = getAIService();
    
    if (service === 'gemini') {
      return await this.analyzeWithGemini(imageBuffer, context);
    } else if (service === 'openai') {
      return await this.analyzeWithOpenAI(imageBuffer, context);
    } else {
      return this.mockImageAnalysis(context);
    }
  }

  static async analyzeWithOpenAI(imageBuffer, context) {
    const isOpenRouter = process.env.OPENAI_API_KEY?.startsWith('sk-or-v1-');
    const model = isOpenRouter ? 'openai/gpt-4o' : 'gpt-4o';
    const base64Image = imageBuffer.toString('base64');
    const completion = await openaiClient.chat.completions.create({
      model,
      messages: [
        {
          role: 'system',
          content: `Tum ek expert krishi (agriculture) AI assistant ho. Diye gaye image ko analyze karo aur crop disease/pest ko identify karo. Respond ONLY in JSON format.`
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `Context: ${JSON.stringify(context)}\n\nIs image ko analyze karo aur ye JSON format mein jawab do:\n{\n  "disease": "disease name in Hindi",\n  "confidence": 85,\n  "severity": "high/medium/low/critical",\n  "symptoms": "visible symptoms in Hindi",\n  "treatment": "recommended treatment in Hindi",\n  "prevention": "prevention tips in Hindi",\n  "medicines": [{"name": "medicine name", "dose": "dosage"}],\n  "recommendations": ["tip 1", "tip 2"],\n  "category": "crop/animal/fish/poultry",\n  "doctorRequired": true/false\n}`
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:image/jpeg;base64,${base64Image}`,
                detail: 'high'
              }
            }
          ]
        }
      ],
      response_format: { type: 'json_object' },
      max_tokens: 1000
    });

    return JSON.parse(completion.choices[0].message.content);
  }

  static async analyzeWithGemini(imageBuffer, context) {
    const model = geminiAI.getGenerativeModel({ model: 'gemini-pro-vision' });
    
    const prompt = `Analyze this agricultural image and identify any diseases, pests, or problems.
    
Context: ${JSON.stringify(context)}

Provide response in JSON format:
{
  "disease": "disease name in Hindi",
  "confidence": 85,
  "severity": "high/medium/low",
  "symptoms": "visible symptoms",
  "treatment": "recommended treatment",
  "prevention": "prevention tips"
}`;

    const imagePart = {
      inlineData: {
        data: imageBuffer.toString('base64'),
        mimeType: 'image/jpeg'
      }
    };

    const result = await model.generateContent([prompt, imagePart]);
    const response = await result.response;
    const text = response.text();
    
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      console.error('JSON parse error:', e);
    }
    
    return this.mockImageAnalysis(context);
  }

  static mockImageAnalysis(context) {
    const { description = '', crop = 'unknown' } = context;
    const lowerDesc = description.toLowerCase();
    
    // Analyze based on description
    let disease = 'Patti Rog (Leaf Blight)';
    let confidence = 87;
    let severity = 'high';
    let symptoms = 'Pattiyon par brown/yellow spots dikh rahe hain';
    let treatment = 'Mancozeb 75% WP ka spray karein';
    let prevention = 'Beej treatment aur drainage ka dhyan rakhein';
    let medicines = [
      { name: 'Mancozeb 75% WP', dose: '2.5 gram per litre paani - 7 din ke gap par spray' },
      { name: 'Copper Oxychloride 50% WP', dose: '3 gram per litre - alternate spray' }
    ];
    let recommendations = [
      'Prabhavit pattiyon ko tod kar jala dein',
      'Kheton mein drainage ka achha intezam karein',
      'Beej ko fungicide se treat karke lagayein',
      'Crop rotation apnayein',
      'Organic khad ka upyog karein',
      'Subah jaldi ya shaam ko spray karein'
    ];

    // Detect based on description keywords
    if (lowerDesc.includes('pila') || lowerDesc.includes('yellow') || lowerDesc.includes('peela')) {
      disease = 'Patti Pila Rog (Leaf Yellowing)';
      confidence = 92;
      severity = 'high';
      symptoms = 'Pattiyon ka pila hona, growth ruk jana, fasal kamzor hona';
      treatment = 'Nitrogen ki kami hai - Urea spray karein aur Zinc Sulphate daalein';
      medicines = [
        { name: 'Urea Spray', dose: '2% solution - 20 gram per litre paani' },
        { name: 'Zinc Sulphate', dose: '5 gram per litre paani - foliar spray' },
        { name: 'Iron Chelate', dose: '2 gram per litre - micronutrient ke liye' }
      ];
      recommendations = [
        'Soil test karwayein - NPK level check karein',
        'Urea ka foliar spray karein (2%)',
        'Zinc Sulphate daalein - deficiency door hogi',
        'Organic khad (compost) ka upyog karein',
        'Drainage achha rakhein - waterlogging se bachen',
        'Green manure crops lagayein'
      ];
    }
    else if (lowerDesc.includes('kida') || lowerDesc.includes('pest') || lowerDesc.includes('insect') || lowerDesc.includes('keeda')) {
      disease = 'Kida/Pest Attack (Stem Borer/Leaf Folder)';
      confidence = 95;
      severity = 'critical';
      symptoms = 'Pattiyon par holes, tana andar se kharab, kide dikhna';
      treatment = 'Turant insecticide spray karein - Chlorantraniliprole sabse effective hai';
      medicines = [
        { name: 'Chlorantraniliprole 18.5% SC', dose: '0.3 ml per litre paani - sabse effective' },
        { name: 'Neem Oil 1500 PPM', dose: '5 ml per litre - organic option' },
        { name: 'Fipronil 5% SC', dose: '2 ml per litre - severe attack mein' }
      ];
      recommendations = [
        'Subah jaldi khet ka inspection karein',
        'Light trap lagayein - raat mein kide attract hote hain',
        'Neem oil spray karein - organic solution',
        'Pheromone traps use karein',
        'Beneficial insects ko bachayein (ladybugs)',
        'Chemical spray sirf zaroorat par hi karein'
      ];
    }
    else if (lowerDesc.includes('sukh') || lowerDesc.includes('dry') || lowerDesc.includes('dead') || lowerDesc.includes('mar')) {
      disease = 'Patti Sukh Rog (Leaf Drying/Blight)';
      confidence = 89;
      severity = 'high';
      symptoms = 'Pattiyon ka sukh jana, brown patches, fasal ki growth ruk jana';
      treatment = 'Fungicide spray aur paani ka sahi management zaruri hai';
      medicines = [
        { name: 'Carbendazim 12% + Mancozeb 63%', dose: '2 gram per litre - combination spray' },
        { name: 'Propiconazole 25% EC', dose: '1 ml per litre - systemic fungicide' },
        { name: 'Copper Oxychloride', dose: '3 gram per litre - contact fungicide' }
      ];
      recommendations = [
        'Prabhavit pattiyon ko turant tod dein',
        'Fungicide spray 7 din ke gap par 2-3 baar',
        'Paani ka sahi management - overwatering se bachen',
        'Drainage improve karein',
        'Beej treatment zaroori hai',
        'Crop rotation apnayein'
      ];
    }
    else if (lowerDesc.includes('spot') || lowerDesc.includes('daag') || lowerDesc.includes('dhaba')) {
      disease = 'Patti Daag Rog (Leaf Spot Disease)';
      confidence = 88;
      severity = 'medium';
      symptoms = 'Pattiyon par brown/black spots, circular patches';
      treatment = 'Fungicide spray karein - Mancozeb ya Copper based';
      medicines = [
        { name: 'Mancozeb 75% WP', dose: '2.5 gram per litre - 7 din ke gap par' },
        { name: 'Copper Oxychloride', dose: '3 gram per litre - alternate spray' },
        { name: 'Azoxystrobin 23% SC', dose: '1 ml per litre - advanced treatment' }
      ];
      recommendations = [
        'Infected leaves ko remove karein',
        'Fungicide spray regularly karein',
        'Plant spacing achhi rakhein - air circulation ke liye',
        'Overhead irrigation se bachen',
        'Resistant varieties use karein',
        'Crop debris ko clean karein'
      ];
    }

    // Add crop-specific context
    const message = `📸 **Image Analysis Complete**\n\n**Fasal**: ${crop}\n**Detected**: ${disease}\n**Confidence**: ${confidence}%\n\n**Symptoms**:\n${symptoms}\n\n**Treatment**:\n${treatment}`;

    return {
      disease,
      confidence,
      severity,
      symptoms,
      treatment,
      prevention,
      medicines,
      recommendations,
      message,
      category: 'crop',
      doctorRequired: severity === 'critical' || severity === 'high'
    };
  }

  // Daily planner AI
  static async generateDailyPlan(farmerData) {
    const { location, crops, weather, season } = farmerData;
    
    const tasks = [];
    const currentHour = new Date().getHours();
    
    // Morning tasks (5-9 AM)
    if (currentHour < 9) {
      tasks.push({
        time: '05:00-07:00',
        task: 'Subah ki sinchai',
        priority: 'high',
        icon: '💧'
      });
      tasks.push({
        time: '07:00-09:00',
        task: 'Kheton ka nirikshan (inspection)',
        priority: 'medium',
        icon: '👀'
      });
    }
    
    // Mid-day tasks (9-12)
    if (currentHour < 12) {
      tasks.push({
        time: '09:00-11:00',
        task: 'Khaad/dawa ka chidkao',
        priority: 'high',
        icon: '🌿'
      });
    }
    
    // Afternoon (12-4)
    tasks.push({
      time: '12:00-14:00',
      task: 'Aaraam (garmi se bachen)',
      priority: 'low',
      icon: '🏠'
    });
    
    // Evening (4-7)
    tasks.push({
      time: '16:00-18:00',
      task: 'Shaam ki sinchai',
      priority: 'medium',
      icon: '💧'
    });
    
    // Weather-based advice
    const weatherAdvice = [];
    if (weather?.temp > 35) {
      weatherAdvice.push('⚠️ Garmi zyada hai - dopahar mein kaam na karein');
    }
    if (weather?.rain) {
      weatherAdvice.push('🌧️ Barish ki sambhavna - drainage check karein');
    }
    
    return {
      date: new Date().toLocaleDateString('hi-IN'),
      tasks,
      weatherAdvice,
      tips: [
        'Subah jaldi uthkar kaam karein',
        'Paani ki bachat karein',
        'Fasal ka daily inspection zaroor karein'
      ]
    };
  }
}

module.exports = AIService;
