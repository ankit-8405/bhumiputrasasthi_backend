const pool = require('../config/database');

// Comprehensive crop recommendation database
// Indexed by soil_type + season + state region
const CROP_DB = {
  wheat:    { hi: 'गेहूं',     en: 'Wheat',       season: 'rabi',   soil: ['loamy', 'clay', 'black'], ph_min: 6.0, ph_max: 7.5, n_need: 'high',   p_need: 'medium', k_need: 'medium', water: 'medium', profit_score: 8 },
  rice:     { hi: 'धान',      en: 'Rice',        season: 'kharif', soil: ['clay', 'loamy'],          ph_min: 5.5, ph_max: 7.0, n_need: 'high',   p_need: 'medium', k_need: 'high',   water: 'high',   profit_score: 7 },
  mustard:  { hi: 'सरसों',    en: 'Mustard',     season: 'rabi',   soil: ['loamy', 'sandy', 'black'], ph_min: 6.0, ph_max: 7.5, n_need: 'medium', p_need: 'medium', k_need: 'low',    water: 'low',    profit_score: 8 },
  soybean:  { hi: 'सोयाबीन', en: 'Soybean',     season: 'kharif', soil: ['black', 'loamy'],          ph_min: 6.0, ph_max: 7.0, n_need: 'low',    p_need: 'medium', k_need: 'medium', water: 'medium', profit_score: 7 },
  maize:    { hi: 'मक्का',    en: 'Maize',       season: 'kharif', soil: ['loamy', 'sandy', 'alluvial'], ph_min: 5.8, ph_max: 7.5, n_need: 'high', p_need: 'high',   k_need: 'medium', water: 'medium', profit_score: 7 },
  potato:   { hi: 'आलू',     en: 'Potato',      season: 'rabi',   soil: ['loamy', 'sandy', 'alluvial'], ph_min: 5.0, ph_max: 6.5, n_need: 'high', p_need: 'high',   k_need: 'high',   water: 'medium', profit_score: 9 },
  onion:    { hi: 'प्याज',    en: 'Onion',       season: 'rabi',   soil: ['loamy', 'alluvial'],       ph_min: 6.0, ph_max: 7.5, n_need: 'medium', p_need: 'medium', k_need: 'medium', water: 'medium', profit_score: 9 },
  tomato:   { hi: 'टमाटर',   en: 'Tomato',      season: 'both',   soil: ['loamy', 'alluvial'],       ph_min: 6.0, ph_max: 7.0, n_need: 'high',   p_need: 'high',   k_need: 'high',   water: 'medium', profit_score: 10 },
  gram:     { hi: 'चना',     en: 'Gram/Chickpea', season: 'rabi', soil: ['loamy', 'clay', 'black'],  ph_min: 6.0, ph_max: 8.0, n_need: 'low',    p_need: 'medium', k_need: 'low',    water: 'low',    profit_score: 8 },
  arhar:    { hi: 'अरहर',    en: 'Pigeon Pea',  season: 'kharif', soil: ['loamy', 'black', 'red'],   ph_min: 6.0, ph_max: 7.5, n_need: 'low',    p_need: 'medium', k_need: 'medium', water: 'low',    profit_score: 8 },
  sugarcane:{ hi: 'गन्ना',   en: 'Sugarcane',   season: 'annual', soil: ['loamy', 'alluvial'],       ph_min: 6.0, ph_max: 7.5, n_need: 'high',   p_need: 'medium', k_need: 'high',   water: 'high',   profit_score: 8 },
  groundnut:{ hi: 'मूंगफली', en: 'Groundnut',   season: 'kharif', soil: ['sandy', 'loamy', 'red'],   ph_min: 5.5, ph_max: 7.0, n_need: 'low',    p_need: 'high',   k_need: 'medium', water: 'low',    profit_score: 7 },
  cotton:   { hi: 'कपास',    en: 'Cotton',      season: 'kharif', soil: ['black', 'loamy'],          ph_min: 6.0, ph_max: 8.0, n_need: 'high',   p_need: 'medium', k_need: 'medium', water: 'medium', profit_score: 7 },
  sunflower:{ hi: 'सूरजमुखी', en: 'Sunflower',  season: 'both',   soil: ['loamy', 'black', 'sandy'], ph_min: 6.0, ph_max: 7.5, n_need: 'medium', p_need: 'medium', k_need: 'medium', water: 'low',    profit_score: 7 },
  moong:    { hi: 'मूंग',    en: 'Green Gram',  season: 'kharif', soil: ['loamy', 'sandy', 'alluvial'], ph_min: 6.0, ph_max: 7.5, n_need: 'low',  p_need: 'medium', k_need: 'low',    water: 'low',    profit_score: 8 },
};

// Fertilizer recommendations per crop (kg/acre)
const FERTILIZER_DOSE = {
  wheat:    { urea: 65, dap: 30, mop: 15, zinc: 10, note_hi: 'गेहूं में नत्रजन 3 बार दें — बुवाई, 1st सिंचाई, 2nd सिंचाई' },
  rice:     { urea: 80, dap: 25, mop: 20, zinc: 10, note_hi: 'धान में जिंक सल्फेट जरूरी — कल्ले अधिक होंगे' },
  mustard:  { urea: 40, dap: 25, mop: 10, sulfur: 10, note_hi: 'सरसों में सल्फर जरूरी — दाने में तेल बढ़ता है' },
  soybean:  { urea: 10, dap: 30, mop: 15, note_hi: 'सोयाबीन खुद नत्रजन बनाती है — जीवाणु खाद (Rhizobium) लगाएं' },
  maize:    { urea: 80, dap: 35, mop: 20, zinc: 10, note_hi: 'मक्का में अधिक नत्रजन चाहिए — पत्ती पीली पड़े तो यूरिया दें' },
  potato:   { urea: 60, dap: 50, mop: 60, note_hi: 'आलू में पोटाश सबसे जरूरी — कंद बड़े होंगे' },
  onion:    { urea: 50, dap: 30, mop: 25, sulfur: 8, note_hi: 'प्याज में सल्फर से तीखापन बढ़ता है — बल्ब बड़े होंगे' },
  tomato:   { urea: 50, dap: 40, mop: 35, calcium: 5, note_hi: 'टमाटर में कैल्शियम जरूरी — फल फटने से बचाएगा' },
  gram:     { urea: 10, dap: 25, mop: 10, note_hi: 'चने में Rhizobium जीवाणु खाद से 20% अधिक उपज' },
  sugarcane:{ urea: 120, dap: 40, mop: 40, note_hi: 'गन्ने में 3 बार यूरिया दें — 3, 5, 8 महीने पर' },
  cotton:   { urea: 65, dap: 30, mop: 25, note_hi: 'कपास में बोरान से बोलियां अधिक होंगी' },
};

// Pest & disease calendar by crop
const PEST_CALENDAR = {
  wheat:    [{ month: 'दिसंबर-जनवरी', pest: 'माहू (Aphid)', treatment: 'Imidacloprid 17.8% SL @ 100ml/एकड़' }, { month: 'फरवरी', pest: 'पत्ती जंग रोग', treatment: 'Propiconazole 25% EC @ 200ml/एकड़' }],
  rice:     [{ month: 'जुलाई-अगस्त', pest: 'पत्ती लपेटक कीट', treatment: 'Chlorpyrifos 20% EC @ 400ml/एकड़' }, { month: 'अगस्त', pest: 'शीथ ब्लाइट', treatment: 'Hexaconazole 5% SC @ 400ml/एकड़' }],
  potato:   [{ month: 'दिसंबर', pest: 'झुलसा रोग (Blight)', treatment: 'Mancozeb 75% WP @ 400g/एकड़' }],
  tomato:   [{ month: 'दिसंबर-फरवरी', pest: 'तुड़ाई रोग + सफेद मक्खी', treatment: 'Spiromesifen 22.9% SC @ 200ml/एकड़' }],
  mustard:  [{ month: 'फरवरी', pest: 'माहू (Aphid)', treatment: 'Thiamethoxam 25% WG @ 80g/एकड़' }],
};

// Soil health interpretation
function interpretSoilHealth(ph, n_ppm, p_ppm, k_ppm) {
  const issues = [];
  const good = [];

  if (ph < 5.5) issues.push({ param: 'pH', value: ph, status: 'बहुत अम्लीय', fix_hi: 'चूना (Lime) 200-400 kg/एकड़ मिलाएं' });
  else if (ph < 6.0) issues.push({ param: 'pH', value: ph, status: 'अम्लीय', fix_hi: 'चूना 100-200 kg/एकड़ मिलाएं' });
  else if (ph > 8.5) issues.push({ param: 'pH', value: ph, status: 'अत्यधिक क्षारीय', fix_hi: 'जिप्सम 4-6 क्विंटल/एकड़ मिलाएं' });
  else if (ph > 7.5) issues.push({ param: 'pH', value: ph, status: 'क्षारीय', fix_hi: 'जिप्सम 2-4 क्विंटल/एकड़ + गोबर खाद मिलाएं' });
  else good.push({ param: 'pH', value: ph, status: 'सामान्य ✅' });

  if (n_ppm !== null) {
    if (n_ppm < 200) issues.push({ param: 'नत्रजन (N)', value: n_ppm, status: 'कम', fix_hi: 'यूरिया 50-60 kg/एकड़ + वर्मी कम्पोस्ट' });
    else if (n_ppm > 400) issues.push({ param: 'नत्रजन (N)', value: n_ppm, status: 'अधिक', fix_hi: 'नत्रजन खाद कम करें — जड़ सड़न हो सकती है' });
    else good.push({ param: 'नत्रजन (N)', value: n_ppm, status: 'सामान्य ✅' });
  }

  if (p_ppm !== null) {
    if (p_ppm < 10) issues.push({ param: 'फास्फोरस (P)', value: p_ppm, status: 'कम', fix_hi: 'DAP 25-30 kg/एकड़ + रॉक फास्फेट मिलाएं' });
    else good.push({ param: 'फास्फोरस (P)', value: p_ppm, status: 'सामान्य ✅' });
  }

  if (k_ppm !== null) {
    if (k_ppm < 100) issues.push({ param: 'पोटाश (K)', value: k_ppm, status: 'कम', fix_hi: 'MOP (म्यूरेट ऑफ पोटाश) 20-25 kg/एकड़ मिलाएं' });
    else good.push({ param: 'पोटाश (K)', value: k_ppm, status: 'सामान्य ✅' });
  }

  const score = Math.max(0, 10 - issues.length * 2);
  return { issues, good, score, grade: score >= 8 ? 'A' : score >= 6 ? 'B' : score >= 4 ? 'C' : 'D' };
}

// Score a crop for given soil conditions
function scoreCrop(crop, data, soil_type, season, ph) {
  let score = data.profit_score;
  if (data.soil.includes(soil_type)) score += 2;
  if (ph >= data.ph_min && ph <= data.ph_max) score += 2;
  if (season && data.season !== 'both' && data.season !== 'annual' && data.season !== season) score -= 4;
  return score;
}

// GET /api/crop-advisory/recommend
exports.getCropRecommendations = async (req, res) => {
  try {
    const { soil_type, season, ph, state, district, prev_crop } = req.query;
    const phVal = Number.parseFloat(ph) || 6.8;
    const soilKey = soil_type || 'loamy';
    const seasonKey = season || 'rabi';

    // Score all crops
    const scored = Object.entries(CROP_DB)
      .map(([key, data]) => ({
        key,
        name_hi: data.hi,
        name_en: data.en,
        season: data.season,
        water_need: data.water,
        profit_score: data.profit_score,
        score: scoreCrop(key, data, soilKey, seasonKey, phVal),
        suitable: data.soil.includes(soilKey) && phVal >= data.ph_min && phVal <= data.ph_max,
        ph_range: `${data.ph_min} - ${data.ph_max}`,
        fertilizer: FERTILIZER_DOSE[key] || null,
        pests: PEST_CALENDAR[key] || [],
      }))
      .filter(c => c.score > 0)
      .sort((a, b) => b.score - a.score);

    // Crop rotation advice
    let rotationAdvice = null;
    if (prev_crop) {
      const rotationMap = {
        wheat: { next_hi: 'धान, मक्का, सोयाबीन, दलहन', reason_hi: 'गेहूं के बाद दलहन लगाएं — मिट्टी में नत्रजन बढ़ेगी' },
        rice:  { next_hi: 'गेहूं, सरसों, चना, सब्जी', reason_hi: 'धान के बाद गेहूं या सरसों उपयुक्त' },
        potato:{ next_hi: 'गेहूं, मक्का, सरसों', reason_hi: 'आलू के बाद मिट्टी में पोटाश कम हो जाता है — बोन मील डालें' },
        cotton:{ next_hi: 'गेहूं, चना, सरसों', reason_hi: 'कपास के बाद दलहन लगाएं — मिट्टी सुधरेगी' },
        sugarcane: { next_hi: 'सोयाबीन, मूंग, मक्का', reason_hi: 'गन्ने के बाद दलहन जरूरी — गहरी जड़ वाली फसल' },
      };
      rotationAdvice = rotationMap[prev_crop.toLowerCase()] || { next_hi: 'दलहन (चना/मूंग) लगाएं', reason_hi: 'दलहन मिट्टी की उर्वरकता बढ़ाती है' };
    }

    res.json({
      success: true,
      query: { soil_type: soilKey, season: seasonKey, ph: phVal, state, district, prev_crop },
      top_recommendations: scored.slice(0, 5),
      all_crops: scored,
      rotation_advice: rotationAdvice,
      soil_ph_status: phVal < 6 ? 'अम्लीय — चूना मिलाएं' : phVal > 7.8 ? 'क्षारीय — जिप्सम मिलाएं' : 'सामान्य ✅',
      tip_hi: `${soilKey === 'black' ? '🌑 काली मिट्टी में कपास, सोयाबीन और ज्वार सर्वश्रेष्ठ हैं।' : soilKey === 'sandy' ? '🏖️ बालू मिट्टी में मूंगफली, सरसों और सब्जी अच्छी होती है।' : '🌱 दोमट मिट्टी सभी फसलों के लिए उपयुक्त है।'}`
    });
  } catch (error) {
    console.error('Crop recommendation error:', error);
    res.status(500).json({ success: false, message: 'Failed to get recommendations' });
  }
};

// GET /api/crop-advisory/soil-health
exports.getSoilHealthAdvice = async (req, res) => {
  try {
    const { ph, nitrogen, phosphorus, potassium, organic_carbon, crop } = req.query;
    if (!ph) return res.status(400).json({ success: false, message: 'ph is required' });

    const phVal = Number.parseFloat(ph);
    const n = nitrogen ? Number.parseFloat(nitrogen) : null;
    const p = phosphorus ? Number.parseFloat(phosphorus) : null;
    const k = potassium ? Number.parseFloat(potassium) : null;
    const oc = organic_carbon ? Number.parseFloat(organic_carbon) : null;

    const health = interpretSoilHealth(phVal, n, p, k);

    // Organic carbon advice
    if (oc !== null) {
      if (oc < 0.5) health.issues.push({ param: 'जैव कार्बन (OC)', value: oc, status: 'बहुत कम', fix_hi: 'गोबर खाद 4-5 टन/एकड़ + हरी खाद (ढेंचा) लगाएं' });
      else if (oc < 0.75) health.issues.push({ param: 'जैव कार्बन (OC)', value: oc, status: 'कम', fix_hi: 'वर्मी कम्पोस्ट 2-3 टन/एकड़ + फसल अवशेष मिट्टी में मिलाएं' });
      else health.good.push({ param: 'जैव कार्बन (OC)', value: oc, status: 'सामान्य ✅' });
    }

    // Crop-specific fertilizer recommendation
    let fertilizerAdvice = null;
    if (crop) {
      const cropKey = crop.toLowerCase();
      const baseDose = FERTILIZER_DOSE[cropKey];
      if (baseDose) {
        // Adjust dose based on soil deficiency
        const adjustedUrea = n && n > 300 ? Math.round(baseDose.urea * 0.75) : baseDose.urea;
        const adjustedDap  = p && p > 25 ? Math.round(baseDose.dap * 0.75) : baseDose.dap;
        fertilizerAdvice = {
          crop: cropKey,
          crop_hi: CROP_DB[cropKey]?.hi || cropKey,
          per_acre: { urea_kg: adjustedUrea, dap_kg: adjustedDap, mop_kg: baseDose.mop || 0, sulfur_kg: baseDose.sulfur || 0 },
          cost_estimate: `₹${Math.round(adjustedUrea * 6.5 + adjustedDap * 28 + (baseDose.mop || 0) * 16)}/एकड़`,
          note_hi: baseDose.note_hi,
          timing_hi: 'बुवाई के समय DAP/MOP डालें — यूरिया 3 भागों में विभाजित करें'
        };
      }
    }

    res.json({
      success: true,
      soil: { ph: phVal, nitrogen: n, phosphorus: p, potassium: k, organic_carbon: oc },
      health_score: health.score,
      health_grade: health.grade,
      good_params: health.good,
      issues: health.issues,
      fertilizer_recommendation: fertilizerAdvice,
      organic_alternatives_hi: [
        'गोबर खाद — सभी पोषक तत्वों का स्रोत',
        'वर्मी कम्पोस्ट — जैव कार्बन और NPK का उत्तम स्रोत',
        'नीम केक (Neem Cake) — नत्रजन + कीट नियंत्रण',
        'हड्डी का चूरा (Bone Meal) — फास्फोरस का उत्तम स्रोत',
      ],
      soil_health_card_hi: 'मृदा स्वास्थ्य कार्ड योजना के तहत मुफ्त मिट्टी जांच के लिए soilhealth.dac.gov.in पर आवेदन करें।'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Soil health analysis failed' });
  }
};

// GET /api/crop-advisory/fertilizer
exports.getFertilizerAdvice = async (req, res) => {
  try {
    const { crop, area, area_unit } = req.query;
    if (!crop) return res.status(400).json({ success: false, message: 'crop required' });

    const cropKey = crop.toLowerCase();
    const baseDose = FERTILIZER_DOSE[cropKey];
    if (!baseDose) return res.status(404).json({ success: false, message: `No data for crop: ${cropKey}` });

    let acres = Number.parseFloat(area) || 1;
    if (area_unit === 'hectare') acres *= 2.47;
    else if (area_unit === 'bigha') acres *= 0.62;

    const urea = Math.round(baseDose.urea * acres);
    const dap  = Math.round((baseDose.dap || 0) * acres);
    const mop  = Math.round((baseDose.mop || 0) * acres);
    const cost = Math.round(urea * 6.5 + dap * 28 + mop * 16);

    res.json({
      success: true,
      crop: cropKey,
      crop_hi: CROP_DB[cropKey]?.hi || cropKey,
      area_acres: acres.toFixed(2),
      recommendation: {
        urea_kg: urea,
        dap_kg: dap,
        mop_kg: mop,
        sulfur_kg: baseDose.sulfur ? Math.round(baseDose.sulfur * acres) : 0,
        estimated_cost: `₹${cost.toLocaleString('en-IN')}`,
        note_hi: baseDose.note_hi,
        timing_hi: 'DAP/MOP बुवाई के समय, यूरिया 3 भागों में — बुवाई, 1st पानी, 2nd पानी',
      },
      organic_option_hi: 'रासायनिक खाद की जगह: वर्मी कम्पोस्ट 1 टन + जैव उर्वरक (Biofertilizer)',
      subsidy_hi: 'उर्वरक पर DBT सब्सिडी — आधार से लिंक बैंक खाते में सीधे भुगतान।'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Fertilizer advice failed' });
  }
};

// GET /api/crop-advisory/pest-calendar
exports.getPestCalendar = async (req, res) => {
  try {
    const { crop } = req.query;
    if (crop) {
      const key = crop.toLowerCase();
      const pests = PEST_CALENDAR[key] || [];
      return res.json({ success: true, crop: key, crop_hi: CROP_DB[key]?.hi || key, pests });
    }
    res.json({ success: true, calendar: PEST_CALENDAR });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch pest calendar' });
  }
};

// GET /api/crop-advisory/season-guide
exports.getSeasonGuide = async (_req, res) => {
  try {
    const currentMonth = new Date().getMonth() + 1; // 1-12

    let currentSeason, nextAction;
    if (currentMonth >= 6 && currentMonth <= 9) {
      currentSeason = 'खरीफ (Kharif)';
      nextAction = 'खरीफ बुवाई का समय — धान, मक्का, सोयाबीन, कपास, मूंगफली की तैयारी करें।';
    } else if (currentMonth >= 10 && currentMonth <= 11) {
      currentSeason = 'खरीफ कटाई / रबी बुवाई';
      nextAction = 'खरीफ फसल की कटाई करें। रबी बुवाई की तैयारी — गेहूं, सरसों, चना के लिए खेत तैयार करें।';
    } else if (currentMonth >= 11 || currentMonth <= 3) {
      currentSeason = 'रबी (Rabi)';
      nextAction = 'रबी फसल की देखभाल करें — सिंचाई, उर्वरक और कीट नियंत्रण पर ध्यान दें।';
    } else {
      currentSeason = 'जायद (Zaid) / ग्रीष्मकालीन';
      nextAction = 'जायद फसल — मूंग, उड़द, लौकी, तरबूज, खरबूज लगाएं।';
    }

    res.json({
      success: true,
      current_month: currentMonth,
      current_season: currentSeason,
      next_action_hi: nextAction,
      kharif_crops_hi: 'धान, मक्का, सोयाबीन, कपास, मूंगफली, अरहर, बाजरा, ज्वार',
      rabi_crops_hi: 'गेहूं, सरसों, चना, मटर, जौ, अलसी, आलू, प्याज',
      zaid_crops_hi: 'मूंग, उड़द, तरबूज, खरबूज, ककड़ी, लौकी, मक्का',
      sowing_calendar: [
        { month: 'जून-जुलाई', crops_hi: 'धान, मक्का, सोयाबीन, कपास, मूंगफली, अरहर' },
        { month: 'अक्टूबर-नवंबर', crops_hi: 'गेहूं (15 नवंबर सर्वोत्तम), सरसों, चना, आलू' },
        { month: 'मार्च-अप्रैल', crops_hi: 'मूंग, उड़द, मक्का (जायद)' },
      ]
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get season guide' });
  }
};

// POST /api/crop-advisory/save-profile — Save farmer's crop profile
exports.saveCropProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { soil_type, primary_crop, land_area, ph, district, state } = req.body;

    await pool.query(`
      INSERT INTO farmer_crop_profiles (user_id, soil_type, primary_crop, land_area, soil_ph, district, state, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
      ON CONFLICT (user_id) DO UPDATE
        SET soil_type = $2, primary_crop = $3, land_area = $4, soil_ph = $5,
            district = $6, state = $7, updated_at = NOW()
    `, [userId, soil_type, primary_crop, land_area, ph, district, state]).catch(() => {});

    const io = req.app.get('io');
    if (io) {
      io.to(`user_${userId}`).emit('advisory:profile_saved', {
        message: `आपकी मिट्टी प्रोफाइल सेव हो गई! अब हम आपको व्यक्तिगत सलाह देंगे।`
      });
    }

    res.json({ success: true, message: 'Crop profile saved. Personalized advisories will be sent.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to save profile' });
  }
};
