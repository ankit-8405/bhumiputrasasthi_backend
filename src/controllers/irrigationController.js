const pool = require('../config/database');
const WeatherService = require('../services/weatherService');

// Crop water requirement data (liters per day per acre)
const CROP_WATER_NEEDS = {
  wheat:     { hi: 'गेहूं',     en: 'Wheat',     daily_liters: 3500, season: 'rabi',   stages: ['बुवाई', 'जुताई', 'फूल', 'दाना भरना', 'पकाव'] },
  rice:      { hi: 'धान',      en: 'Rice',      daily_liters: 6000, season: 'kharif', stages: ['नर्सरी', 'रोपाई', 'कल्ले', 'फूल', 'पकाव'] },
  maize:     { hi: 'मक्का',    en: 'Maize',     daily_liters: 4000, season: 'kharif', stages: ['बुवाई', 'अंकुरण', 'वानस्पतिक', 'फूल', 'दाना'] },
  mustard:   { hi: 'सरसों',    en: 'Mustard',   daily_liters: 2500, season: 'rabi',   stages: ['बुवाई', 'वानस्पतिक', 'फूल', 'फली', 'पकाव'] },
  sugarcane: { hi: 'गन्ना',    en: 'Sugarcane', daily_liters: 8000, season: 'annual', stages: ['अंकुरण', 'कल्ले', 'वृद्धि', 'परिपक्वता'] },
  potato:    { hi: 'आलू',     en: 'Potato',    daily_liters: 4500, season: 'rabi',   stages: ['बुवाई', 'अंकुरण', 'वानस्पतिक', 'कंद', 'पकाव'] },
  tomato:    { hi: 'टमाटर',   en: 'Tomato',    daily_liters: 3800, season: 'rabi',   stages: ['नर्सरी', 'रोपाई', 'वानस्पतिक', 'फूल', 'फल'] },
  onion:     { hi: 'प्याज',    en: 'Onion',     daily_liters: 3000, season: 'rabi',   stages: ['नर्सरी', 'रोपाई', 'वानस्पतिक', 'बल्ब', 'पकाव'] },
  soybean:   { hi: 'सोयाबीन', en: 'Soybean',   daily_liters: 3500, season: 'kharif', stages: ['बुवाई', 'अंकुरण', 'वानस्पतिक', 'फूल', 'फली'] },
  cotton:    { hi: 'कपास',    en: 'Cotton',    daily_liters: 5000, season: 'kharif', stages: ['बुवाई', 'अंकुरण', 'वानस्पतिक', 'फूल', 'बोल'] },
  gram:      { hi: 'चना',     en: 'Gram',      daily_liters: 2200, season: 'rabi',   stages: ['बुवाई', 'अंकुरण', 'वानस्पतिक', 'फूल', 'फली'] },
  groundnut: { hi: 'मूंगफली', en: 'Groundnut', daily_liters: 3200, season: 'kharif', stages: ['बुवाई', 'अंकुरण', 'वानस्पतिक', 'फूल', 'फली'] },
};

// Irrigation method comparison
const IRRIGATION_METHODS = [
  {
    id: 'drip',
    name_hi: 'ड्रिप सिंचाई',
    name_en: 'Drip Irrigation',
    efficiency: 90,
    water_saving_pct: '50-60%',
    suitable_crops: ['tomato', 'onion', 'sugarcane', 'cotton', 'groundnut'],
    cost_per_acre: '₹40,000-60,000',
    subsidy: 'PMKSY — 55-90% सब्सिडी',
    subsidy_pct: 90,
    best_for: 'सब्जी, फल, गन्ना, कपास',
    pros_hi: ['50-60% पानी की बचत', 'उर्वरक सीधे जड़ तक', 'खरपतवार कम'],
    cons_hi: ['लागत अधिक', 'रखरखाव जरूरी', 'खनिज से पाइप बंद हो सकती है'],
  },
  {
    id: 'sprinkler',
    name_hi: 'स्प्रिंकलर सिंचाई',
    name_en: 'Sprinkler Irrigation',
    efficiency: 75,
    water_saving_pct: '30-40%',
    suitable_crops: ['wheat', 'maize', 'soybean', 'mustard', 'gram'],
    cost_per_acre: '₹15,000-25,000',
    subsidy: 'PMKSY — 55-90% सब्सिडी',
    subsidy_pct: 75,
    best_for: 'गेहूं, मक्का, सोयाबीन, दलहन',
    pros_hi: ['30-40% पानी की बचत', 'असमान भूमि के लिए अच्छा', 'ड्रिप से सस्ता'],
    cons_hi: ['तेज हवा में नुकसान', 'ड्रिप से कम कुशल'],
  },
  {
    id: 'flood',
    name_hi: 'बाढ़/नाली सिंचाई',
    name_en: 'Flood/Furrow Irrigation',
    efficiency: 40,
    water_saving_pct: '0%',
    suitable_crops: ['rice', 'sugarcane'],
    cost_per_acre: '₹2,000-5,000',
    subsidy: 'कोई सब्सिडी नहीं',
    subsidy_pct: 0,
    best_for: 'धान, गन्ना',
    pros_hi: ['सस्ती विधि', 'कोई उपकरण नहीं चाहिए'],
    cons_hi: ['60% पानी बर्बाद', 'जड़ सड़न का खतरा', 'खरपतवार अधिक'],
  },
];

// GET /api/irrigation/advice
exports.getIrrigationAdvice = async (req, res) => {
  try {
    const { crop, lat, lon, soil_type, land_area } = req.query;

    const cropKey = (crop || 'wheat').toLowerCase();
    const cropData = CROP_WATER_NEEDS[cropKey] || CROP_WATER_NEEDS.wheat;
    const area = Number.parseFloat(land_area) || 1;

    // Weather-based adjustment
    let weatherFactor = 1.0;
    let weatherInfo = null;
    let weatherAdjustment = 'सामान्य (मौसम डेटा उपलब्ध नहीं)';
    try {
      if (lat && lon) {
        weatherInfo = await WeatherService.getCurrentWeatherByCoords(Number.parseFloat(lat), Number.parseFloat(lon));
        if (weatherInfo.temp > 40) { weatherFactor = 1.4; weatherAdjustment = 'अत्यधिक गर्मी — 40% अधिक पानी दें'; }
        else if (weatherInfo.temp > 35) { weatherFactor = 1.3; weatherAdjustment = 'तेज गर्मी — 30% अधिक पानी दें'; }
        else if (weatherInfo.temp > 30) { weatherFactor = 1.15; weatherAdjustment = 'गर्मी — 15% अधिक पानी दें'; }
        else if (weatherInfo.temp < 15) { weatherFactor = 0.75; weatherAdjustment = 'ठंड — 25% कम पानी दें'; }
        else if (weatherInfo.temp < 20) { weatherFactor = 0.85; weatherAdjustment = 'हल्की ठंड — 15% कम पानी दें'; }
        if (weatherInfo.humidity > 80) { weatherFactor *= 0.85; weatherAdjustment += ' | अधिक नमी — कम सिंचाई'; }
        if (weatherInfo.rain_today > 5) { weatherFactor *= 0.5; weatherAdjustment = `बारिश हुई (${weatherInfo.rain_today}mm) — आज सिंचाई न करें`; }
      }
    } catch (_) { /* weather optional */ }

    // Soil adjustment
    let soilFactor = 1.0;
    let irrigationFrequency = 'हर 7 दिन';
    if (soil_type === 'sandy') { soilFactor = 1.4; irrigationFrequency = 'हर 3-4 दिन (बालू मिट्टी — पानी जल्दी सूखती है)'; }
    else if (soil_type === 'clay') { soilFactor = 0.8; irrigationFrequency = 'हर 10-12 दिन (चिकनी मिट्टी — पानी देर से सूखती है)'; }
    else if (soil_type === 'loamy') { soilFactor = 1.0; irrigationFrequency = 'हर 7 दिन (दोमट मिट्टी — सर्वोत्तम)'; }
    else if (soil_type === 'black') { soilFactor = 0.85; irrigationFrequency = 'हर 9-10 दिन (काली मिट्टी)'; }

    const dailyNeed = Math.round(cropData.daily_liters * area * weatherFactor * soilFactor);

    // Recommended method
    const recommendedMethod = IRRIGATION_METHODS.find(m => m.suitable_crops.includes(cropKey)) || IRRIGATION_METHODS[1];

    // 7-day schedule
    const days = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
    const today = new Date().getDay();
    const schedule = Array.from({ length: 7 }, (_, i) => {
      const dayIndex = (today + i) % 7;
      const isIrrigationDay = soil_type === 'sandy'
        ? i % 3 === 0
        : soil_type === 'clay' ? i % 10 === 0 || i % 10 === 5
        : i % 7 === 0 || i % 7 === 4;
      return {
        day: days[dayIndex],
        date: new Date(Date.now() + i * 86400000).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short' }),
        needs_irrigation: isIrrigationDay,
        amount_liters: isIrrigationDay ? Math.round(dailyNeed * 1.8) : 0,
        time_recommended: 'सुबह 6-8 बजे या शाम 5-7 बजे',
        alert: i === 0 && weatherInfo?.rain_today > 5 ? '☔ आज बारिश हुई — सिंचाई छोड़ें' : null
      };
    });

    // Cost comparison
    const totalSeasonWater = dailyNeed * 120; // ~120 day season
    const dripSaving = Math.round(totalSeasonWater * 0.55);
    const electricityCostSaved = Math.round(dripSaving / 1000 * 1.2 * 5); // ₹5/kWh, 1.2kW/m3

    res.json({
      success: true,
      data: {
        crop: { key: cropKey, name_hi: cropData.hi, name_en: cropData.en, season: cropData.season },
        water_requirement: {
          daily_liters: dailyNeed,
          weekly_liters: dailyNeed * 7,
          season_liters: totalSeasonWater,
          frequency: irrigationFrequency,
          best_time: 'सुबह 6-8 बजे (वाष्पीकरण सबसे कम)'
        },
        weather_impact: weatherInfo ? {
          temp: weatherInfo.temp,
          humidity: weatherInfo.humidity,
          adjustment: weatherAdjustment,
          factor: weatherFactor
        } : { adjustment: weatherAdjustment },
        soil_type: soil_type || 'loamy',
        growth_stages: cropData.stages,
        recommended_method: recommendedMethod,
        all_methods: IRRIGATION_METHODS,
        weekly_schedule: schedule,
        cost_savings: {
          drip_water_saved_liters: dripSaving,
          electricity_cost_saved: `₹${electricityCostSaved}/season`,
          pmksy_subsidy: `ड्रिप लगाने पर ₹${Math.round(area * 50000 * 0.75)} तक सब्सिडी (PMKSY)`
        },
        tips_hi: [
          '🌅 सुबह 6-8 बजे सिंचाई करें — 30% वाष्पीकरण कम होगा',
          '👆 उंगली 2 इंच मिट्टी में डालें — सूखी हो तो सिंचाई करें',
          '💧 ड्रिप सिंचाई से 50% पानी बचाएं — PMKSY से 75% सब्सिडी पाएं',
          '☔ बारिश के बाद 2-3 दिन सिंचाई न करें',
          '🌡️ 40°C से अधिक तापमान में शाम को सिंचाई करें',
          `💰 1 एकड़ पर ड्रिप लगाने पर ₹${Math.round(area * electricityCostSaved)} बिजली बचेगी`
        ]
      }
    });
  } catch (error) {
    console.error('Irrigation advice error:', error);
    res.status(500).json({ success: false, message: 'Failed to get irrigation advice' });
  }
};

// GET /api/irrigation/calculate
exports.calculateWaterNeed = async (req, res) => {
  try {
    // Accept both `area` and `land_area` for frontend compatibility
    const { crop, area_unit } = req.query;
    const area = req.query.area || req.query.land_area;
    if (!crop || !area) return res.status(400).json({ success: false, message: 'crop and area required' });

    const cropData = CROP_WATER_NEEDS[crop.toLowerCase()];
    if (!cropData) return res.status(404).json({ success: false, message: 'Crop not found. Try: wheat, rice, maize, potato, tomato, onion, soybean, cotton, sugarcane, mustard' });

    let acres = Number.parseFloat(area);
    if (area_unit === 'hectare') acres *= 2.47;
    else if (area_unit === 'bigha') acres *= 0.62;
    else if (area_unit === 'guntha') acres *= 0.025;

    const daily = Math.round(cropData.daily_liters * acres);
    const pumpHours = (daily / 36000).toFixed(1);
    const recommendedMethod = IRRIGATION_METHODS.find(m => m.suitable_crops.includes(crop.toLowerCase())) || IRRIGATION_METHODS[1];

    res.json({
      success: true,
      result: {
        crop: cropData.hi,
        crop_en: cropData.en,
        area_acres: acres.toFixed(2),
        daily_water_liters: daily,
        weekly_liters: daily * 7,
        monthly_liters: daily * 30,
        season_liters: daily * 120,
        pump_hours_per_day: `${pumpHours} घंटे (1HP पंप)`,
        electricity_units_per_day: (daily / 1000 * 1.2 * Number.parseFloat(pumpHours)).toFixed(1),
        irrigation_schedule: cropData.season === 'rabi' ? 'हर 7 दिन पर सिंचाई करें' : 'हर 5 दिन पर सिंचाई करें',
        recommended_method: recommendedMethod ? (recommendedMethod.name_hi || recommendedMethod.name_en) : 'स्प्रिंकलर सिंचाई',
        recommended_method_en: recommendedMethod ? recommendedMethod.name_en : 'Sprinkler Irrigation',
        drip_savings: `ड्रिप लगाने पर ${Math.round(daily * 0.55)} लीटर/दिन बचेंगे`,
        growth_stages: cropData.stages
      },
      // Also include nested calculation for backward compat
      calculation: {
        crop: cropData.hi,
        crop_en: cropData.en,
        area_acres: acres.toFixed(2),
        daily_liters: daily,
        weekly_liters: daily * 7,
        monthly_liters: daily * 30,
        season_liters: daily * 120
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Calculation failed' });
  }
};

// GET /api/irrigation/crops
exports.getCropList = (_req, res) => {
  const crops = Object.entries(CROP_WATER_NEEDS).map(([key, val]) => ({
    key,
    name_hi: val.hi,
    name_en: val.en,
    season: val.season,
    daily_liters_per_acre: val.daily_liters
  }));
  res.json({ success: true, crops });
};

// GET /api/irrigation/subsidy-calculator
exports.calculateSubsidy = async (req, res) => {
  try {
    const { method, area, farmer_category } = req.query;
    if (!method || !area) return res.status(400).json({ success: false, message: 'method and area required' });

    const acres = Number.parseFloat(area);
    const costs = { drip: 50000, sprinkler: 20000, micro_sprinkler: 30000 };
    const baseCost = (costs[method] || 50000) * acres;

    let subsidyPct = 0.55;
    if (farmer_category === 'sc_st') subsidyPct = 0.90;
    else if (farmer_category === 'small_marginal') subsidyPct = 0.75;
    else if (farmer_category === 'general') subsidyPct = 0.55;

    const subsidyAmt = Math.round(baseCost * subsidyPct);
    const farmerShare = Math.round(baseCost - subsidyAmt);

    res.json({
      success: true,
      subsidy: {
        method,
        area_acres: acres,
        total_cost: baseCost,
        subsidy_percent: Math.round(subsidyPct * 100),
        subsidy_amount: subsidyAmt,
        farmer_share: farmerShare,
        scheme: 'PMKSY (प्रधानमंत्री कृषि सिंचाई योजना)',
        apply_at: 'https://pmksy.gov.in',
        helpline: '1800-180-1551',
        note_hi: `आपको केवल ₹${farmerShare.toLocaleString()} देने होंगे — बाकी सरकार देगी!`
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Subsidy calculation failed' });
  }
};

// POST /api/irrigation/schedule — Save personalized schedule
exports.saveSchedule = async (req, res) => {
  try {
    const userId = req.user.id;
    const { crop, area, soil_type, method } = req.body;

    await pool.query(`
      INSERT INTO irrigation_schedules (user_id, crop, area, soil_type, method, created_at)
      VALUES ($1, $2, $3, $4, $5, NOW())
      ON CONFLICT (user_id) DO UPDATE SET crop = $2, area = $3, soil_type = $4, method = $5, updated_at = NOW()
    `, [userId, crop, area, soil_type, method]).catch(() => {});

    const io = req.app.get('io');
    if (io) {
      io.to(`user_${userId}`).emit('irrigation:schedule_saved', {
        message: `सिंचाई शेड्यूल सेव हो गया! हर सिंचाई के दिन आपको सूचना मिलेगी।`,
        crop, method
      });
    }

    res.json({
      success: true,
      message: 'Irrigation schedule saved. You will receive reminders.',
      schedule: { crop, area, soil_type, method }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to save schedule' });
  }
};

// GET /api/irrigation/methods — All irrigation methods
exports.getMethods = (_req, res) => {
  res.json({
    success: true,
    methods: IRRIGATION_METHODS,
    total: IRRIGATION_METHODS.length,
    note_hi: 'PMKSY योजना के तहत ड्रिप/स्प्रिंकलर पर 55-90% सब्सिडी मिलती है।'
  });
};

// GET /api/irrigation/tips — Practical irrigation tips
exports.getTips = (_req, res) => {
  const tips = [
    { hi: '🌅 सुबह 6-8 बजे सिंचाई करें — 30% वाष्पीकरण कम होता है', en: '🌅 Irrigate at 6-8 AM — reduces evaporation by 30%' },
    { hi: '👆 उंगली 2 इंच मिट्टी में डालें — सूखी हो तो ही सिंचाई करें', en: '👆 Insert finger 2 inches in soil — irrigate only if dry' },
    { hi: '💧 ड्रिप सिंचाई से 50-60% पानी बचाएं और PMKSY से 75% सब्सिडी पाएं', en: '💧 Save 50-60% water with drip irrigation — get 75% subsidy via PMKSY' },
    { hi: '☔ बारिश के बाद 2-3 दिन सिंचाई न करें', en: '☔ Skip irrigation for 2-3 days after rainfall' },
    { hi: '🌡️ 40°C से अधिक तापमान में शाम को सिंचाई करें', en: '🌡️ Irrigate in evenings when temperature exceeds 40°C' },
    { hi: '🌱 मल्चिंग से मिट्टी की नमी लंबे समय तक बनी रहती है', en: '🌱 Mulching retains soil moisture for longer periods' },
    { hi: '📏 धान के लिए 2-5 सेमी पानी खेत में रखें — अधिक नहीं', en: '📏 Maintain 2-5 cm water depth for rice — not more' },
    { hi: '💰 सौर पंप लगाएं — PM Kusum से 90% सब्सिडी मिलती है', en: '💰 Install solar pump — get 90% subsidy under PM Kusum' },
    { hi: '🔄 फसल के अलग-अलग चरणों में पानी की जरूरत अलग होती है', en: '🔄 Water needs vary at different crop growth stages' },
    { hi: '🧪 मिट्टी जांच कराएं — सही मिट्टी प्रकार जानने के बाद सिंचाई योजना बनाएं', en: '🧪 Get soil tested — plan irrigation based on your soil type' },
    { hi: '⚡ बिजली से पंप चलाने पर रात को सिंचाई करें — बिजली कम मिलती है दिन में', en: '⚡ Use electric pump at night — better power supply, lower cost' },
    { hi: '🌿 क्यारी बनाकर सिंचाई करें — पानी का समान वितरण होता है', en: '🌿 Make beds before irrigating — ensures even water distribution' },
  ];
  res.json({ success: true, tips, total: tips.length });
};

// GET /api/irrigation/crops
exports.getCropList = (_req, res) => {
  const crops = Object.entries(CROP_WATER_NEEDS).map(([key, val]) => ({
    key,
    name_hi: val.hi,
    name_en: val.en,
    season: val.season,
    daily_liters_per_acre: val.daily_liters
  }));
  res.json({ success: true, crops });
};

// GET /api/irrigation/subsidy-calculator
exports.calculateSubsidy = async (req, res) => {
  try {
    const { method, area, farmer_category } = req.query;
    if (!method || !area) return res.status(400).json({ success: false, message: 'method and area required' });

    const acres = Number.parseFloat(area);
    const costs = { drip: 50000, sprinkler: 20000, micro_sprinkler: 30000 };
    const baseCost = (costs[method] || 50000) * acres;

    // PMKSY subsidy rates
    let subsidyPct = 0.55; // 55% general
    if (farmer_category === 'sc_st') subsidyPct = 0.90;
    else if (farmer_category === 'small_marginal') subsidyPct = 0.75;
    else if (farmer_category === 'general') subsidyPct = 0.55;

    const subsidyAmt = Math.round(baseCost * subsidyPct);
    const farmerShare = Math.round(baseCost - subsidyAmt);

    res.json({
      success: true,
      subsidy: {
        method,
        area_acres: acres,
        total_cost: baseCost,
        subsidy_percent: Math.round(subsidyPct * 100),
        subsidy_amount: subsidyAmt,
        farmer_share: farmerShare,
        scheme: 'PMKSY (प्रधानमंत्री कृषि सिंचाई योजना)',
        apply_at: 'https://pmksy.gov.in',
        helpline: '1800-180-1551',
        note_hi: `आपको केवल ₹${farmerShare.toLocaleString()} देने होंगे — बाकी सरकार देगी!`
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Subsidy calculation failed' });
  }
};

// POST /api/irrigation/schedule — Save personalized schedule
exports.saveSchedule = async (req, res) => {
  try {
    const userId = req.user.id;
    const { crop, area, soil_type, method } = req.body;

    await pool.query(`
      INSERT INTO irrigation_schedules (user_id, crop, area, soil_type, method, created_at)
      VALUES ($1, $2, $3, $4, $5, NOW())
      ON CONFLICT (user_id) DO UPDATE SET crop = $2, area = $3, soil_type = $4, method = $5, updated_at = NOW()
    `, [userId, crop, area, soil_type, method]).catch(() => {});

    // Send real-time reminder setup confirmation
    const io = req.app.get('io');
    if (io) {
      io.to(`user_${userId}`).emit('irrigation:schedule_saved', {
        message: `सिंचाई शेड्यूल सेव हो गया! हर सिंचाई के दिन आपको सूचना मिलेगी।`,
        crop,
        method
      });
    }

    res.json({
      success: true,
      message: 'Irrigation schedule saved. You will receive reminders.',
      schedule: { crop, area, soil_type, method }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to save schedule' });
  }
};
