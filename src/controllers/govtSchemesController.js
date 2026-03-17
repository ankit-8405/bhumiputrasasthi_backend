const pool = require('../config/database');

const SCHEMES = [
  {
    id: 1,
    name_hi: 'प्रधानमंत्री किसान सम्मान निधि (PM-KISAN)',
    name_en: 'PM Kisan Samman Nidhi',
    description_hi: 'छोटे और सीमांत किसानों को प्रति वर्ष ₹6,000 की आर्थिक सहायता तीन किस्तों में।',
    description_en: 'Financial assistance of ₹6,000 per year to small and marginal farmers in 3 installments.',
    benefit: '₹6,000/year',
    benefit_hi: '₹2,000 × 3 किस्तें प्रति वर्ष',
    category: 'financial',
    eligibility_hi: 'सभी भूमिधारक किसान परिवार जिनके पास 2 हेक्टेयर तक कृषि भूमि है।',
    eligibility_en: 'All landholding farmer families with up to 2 hectares of agricultural land.',
    eligibility_checks: { has_land: true, income_limit: null, land_max_hectares: 2, excluded: ['income_tax_payer', 'govt_employee'] },
    documents: ['Aadhaar Card', 'Bank Account', 'Land Records (Khatauniyas)'],
    apply_url: 'https://pmkisan.gov.in',
    helpline: '155261 / 011-23381092',
    is_active: true,
    deadline: 'Year-round',
    disbursed_crore: 3,
    icon: '💰',
    states: 'all'
  },
  {
    id: 2,
    name_hi: 'प्रधानमंत्री फसल बीमा योजना (PMFBY)',
    name_en: 'PM Fasal Bima Yojana',
    description_hi: 'प्राकृतिक आपदाओं, कीटों और बीमारियों से फसल नुकसान पर बीमा कवर। किसान प्रीमियम केवल 2% (खरीफ) और 1.5% (रबी)।',
    description_en: 'Insurance coverage for crop loss due to natural calamities, pests and diseases.',
    benefit: 'Up to ₹2 lakh crop insurance',
    benefit_hi: 'फसल नुकसान पर ₹2 लाख तक बीमा कवर',
    category: 'insurance',
    eligibility_hi: 'सभी किसान जो अधिसूचित फसलें उगाते हैं। KCC लोन वाले किसानों के लिए अनिवार्य।',
    eligibility_en: 'All farmers growing notified crops.',
    eligibility_checks: { has_land: true },
    documents: ['Aadhaar Card', 'Bank Account', 'Land Records', 'Sowing Certificate'],
    apply_url: 'https://pmfby.gov.in',
    helpline: '14447 / 1800-180-1551',
    is_active: true,
    deadline: 'खरीफ: 31 जुलाई | रबी: 31 दिसंबर',
    icon: '🌾',
    states: 'all'
  },
  {
    id: 3,
    name_hi: 'किसान क्रेडिट कार्ड (KCC)',
    name_en: 'Kisan Credit Card',
    description_hi: 'किसानों को कृषि जरूरतों के लिए केवल 4% ब्याज दर पर ₹3 लाख तक ऋण। समय पर चुकाने पर 3% की और छूट।',
    description_en: 'Credit facility to farmers at 4% interest rate for agricultural needs.',
    benefit: 'Credit up to ₹3 lakh at 4% interest',
    benefit_hi: '₹3 लाख तक ऋण — केवल 4% ब्याज (वार्षिक)',
    category: 'credit',
    eligibility_hi: 'सभी किसान, बटाईदार, मौखिक पट्टेदार और स्वयं सहायता समूह।',
    eligibility_en: 'All farmers, sharecroppers, oral lessees and self-help groups.',
    eligibility_checks: { has_land: true },
    documents: ['Aadhaar Card', 'Land Records', 'Passport Photo', 'Bank Account'],
    apply_url: 'https://www.nabard.org/kcc',
    helpline: '1800-180-1111',
    is_active: true,
    deadline: 'Year-round',
    icon: '💳',
    states: 'all'
  },
  {
    id: 4,
    name_hi: 'मृदा स्वास्थ्य कार्ड योजना',
    name_en: 'Soil Health Card Scheme',
    description_hi: 'किसानों को मिट्टी की मुफ्त जांच और उर्वरक सिफारिशों के साथ मृदा स्वास्थ्य कार्ड। हर 3 साल में एक बार।',
    description_en: 'Free Soil Health Cards with soil testing and fertilizer recommendations every 3 years.',
    benefit: 'Free soil testing + recommendations',
    benefit_hi: 'मुफ्त मिट्टी जांच + उर्वरक अनुशंसा कार्ड',
    category: 'soil',
    eligibility_hi: 'सभी किसान।',
    eligibility_en: 'All farmers.',
    eligibility_checks: { has_land: true },
    documents: ['Aadhaar Card', 'Land Records'],
    apply_url: 'https://soilhealth.dac.gov.in',
    helpline: '1800-180-1551',
    is_active: true,
    deadline: 'Year-round',
    icon: '🌱',
    states: 'all'
  },
  {
    id: 5,
    name_hi: 'प्रधानमंत्री कृषि सिंचाई योजना (PMKSY)',
    name_en: 'PM Krishi Sinchai Yojana',
    description_hi: 'ड्रिप और स्प्रिंकलर सिंचाई प्रणाली पर 55-90% सब्सिडी। "हर खेत को पानी, हर बूंद से ज्यादा फसल"।',
    description_en: '55-90% subsidy on drip and sprinkler irrigation systems.',
    benefit: 'Up to 90% subsidy on irrigation',
    benefit_hi: 'ड्रिप/स्प्रिंकलर पर 55-90% सब्सिडी',
    category: 'irrigation',
    eligibility_hi: 'सभी किसान जिनके पास कृषि भूमि है। SC/ST किसानों को अधिक सब्सिडी।',
    eligibility_en: 'All farmers with agricultural land.',
    eligibility_checks: { has_land: true },
    documents: ['Aadhaar Card', 'Land Records', 'Bank Account'],
    apply_url: 'https://pmksy.gov.in',
    helpline: '1800-180-1551',
    is_active: true,
    deadline: 'Year-round',
    icon: '💧',
    states: 'all'
  },
  {
    id: 6,
    name_hi: 'राष्ट्रीय कृषि विकास योजना (RKVY)',
    name_en: 'Rashtriya Krishi Vikas Yojana',
    description_hi: 'FPO और किसान समूहों को खेत से बाजार तक बुनियादी ढांचे और उपकरण के लिए अनुदान।',
    description_en: 'Grants for FPOs and farmer groups for farm-to-market infrastructure.',
    benefit: 'Infrastructure & equipment grants',
    benefit_hi: 'FPO/किसान समूह को उपकरण एवं बुनियादी ढांचा अनुदान',
    category: 'development',
    eligibility_hi: 'किसान समूह और FPO (Farmer Producer Organisation)।',
    eligibility_en: 'Farmer groups and FPOs.',
    eligibility_checks: { group_required: true },
    documents: ['Group Registration', 'Land Records', 'Bank Account'],
    apply_url: 'https://rkvy.nic.in',
    helpline: '011-23382012',
    is_active: true,
    deadline: 'वार्षिक — राज्य कृषि विभाग से संपर्क करें',
    icon: '🚜',
    states: 'all'
  },
  {
    id: 7,
    name_hi: 'ई-नाम (e-NAM) — राष्ट्रीय कृषि बाजार',
    name_en: 'e-NAM — National Agriculture Market',
    description_hi: 'ऑनलाइन ट्रेडिंग प्लेटफॉर्म जो किसानों को देशभर के खरीदारों से सीधे बेहतर मूल्य दिलाता है।',
    description_en: 'Online trading platform connecting farmers to buyers nationwide for better prices.',
    benefit: 'Better market prices + online trading',
    benefit_hi: 'बिना बिचौलिए — सीधे खरीदार से बेहतर दाम',
    category: 'market',
    eligibility_hi: 'सभी किसान।',
    eligibility_en: 'All farmers.',
    eligibility_checks: { has_land: true },
    documents: ['Aadhaar Card', 'Bank Account', 'Mobile Number'],
    apply_url: 'https://enam.gov.in',
    helpline: '1800-270-0224',
    is_active: true,
    deadline: 'Year-round',
    icon: '📱',
    states: 'all'
  },
  {
    id: 8,
    name_hi: 'परंपरागत कृषि विकास योजना (PKVY)',
    name_en: 'Paramparagat Krishi Vikas Yojana',
    description_hi: 'जैविक खेती को बढ़ावा देने के लिए 3 साल में ₹1.5 लाख/हेक्टेयर सहायता। जैविक प्रमाणीकरण में मदद।',
    description_en: '₹1.5 lakh/hectare over 3 years to promote organic farming.',
    benefit: '₹50,000/hectare/year for organic farming',
    benefit_hi: '₹50,000/हेक्टेयर/वर्ष × 3 वर्ष — जैविक खेती के लिए',
    category: 'organic',
    eligibility_hi: 'किसान जो जैविक खेती अपनाना चाहते हैं। 50 किसानों का समूह बनाना होगा।',
    eligibility_en: 'Farmers willing to adopt organic farming in groups of 50.',
    eligibility_checks: { group_required: true },
    documents: ['Aadhaar Card', 'Land Records', 'Group Formation Certificate'],
    apply_url: 'https://pgsindia-ncof.gov.in',
    helpline: '1800-180-1551',
    is_active: true,
    deadline: 'Year-round',
    icon: '🌿',
    states: 'all'
  },
  {
    id: 9,
    name_hi: 'कृषि यंत्र अनुदान योजना (SMAM)',
    name_en: 'Sub-Mission on Agriculture Mechanization (SMAM)',
    description_hi: 'ट्रैक्टर, हार्वेस्टर, रोटावेटर और अन्य कृषि उपकरणों पर 40-50% सब्सिडी।',
    description_en: '40-50% subsidy on tractors, harvesters, rotavators and other agricultural equipment.',
    benefit: '40-50% subsidy on farm machinery',
    benefit_hi: 'ट्रैक्टर/हार्वेस्टर पर 40-50% सब्सिडी',
    category: 'machinery',
    eligibility_hi: 'सभी किसान। SC/ST/महिला किसानों को अधिक सब्सिडी।',
    eligibility_en: 'All farmers. SC/ST/women farmers get higher subsidy.',
    eligibility_checks: { has_land: true },
    documents: ['Aadhaar Card', 'Land Records', 'Bank Account', 'Category Certificate (if SC/ST)'],
    apply_url: 'https://agrimachinery.nic.in',
    helpline: '1800-180-1551',
    is_active: true,
    deadline: 'Year-round — Apply on AgriMachinery portal',
    icon: '🚜',
    states: 'all'
  },
  {
    id: 10,
    name_hi: 'मुख्यमंत्री कृषक दुर्घटना कल्याण योजना (UP)',
    name_en: 'CM Krishak Durghatna Kalyan Yojana (UP)',
    description_hi: 'उत्तर प्रदेश के किसानों को दुर्घटना में मृत्यु/विकलांगता पर ₹5 लाख तक मुआवजा।',
    description_en: '₹5 lakh compensation to UP farmers for accidental death or disability.',
    benefit: 'Up to ₹5 lakh accident compensation',
    benefit_hi: 'दुर्घटना में ₹5 लाख तक मुआवजा',
    category: 'insurance',
    eligibility_hi: 'उत्तर प्रदेश के सभी किसान। आय सीमा: ₹2 लाख प्रति वर्ष।',
    eligibility_en: 'All UP farmers with annual income below ₹2 lakh.',
    eligibility_checks: { has_land: true, income_limit: 200000, state: 'Uttar Pradesh' },
    documents: ['Aadhaar Card', 'Land Records', 'FIR / Hospital Report'],
    apply_url: 'https://up.gov.in',
    helpline: '1800-180-5512',
    is_active: true,
    deadline: '45 दिनों के भीतर आवेदन करें',
    icon: '🛡️',
    states: ['Uttar Pradesh']
  },
  {
    id: 11,
    name_hi: 'कृषि इनपुट अनुदान योजना (Bihar)',
    name_en: 'Krishi Input Anudan Yojana (Bihar)',
    description_hi: 'बिहार में बाढ़/सूखे से फसल नुकसान पर ₹13,500/हेक्टेयर तक अनुदान।',
    description_en: '₹13,500/hectare grant to Bihar farmers for crop loss due to flood/drought.',
    benefit: '₹13,500/hectare crop loss compensation',
    benefit_hi: '₹13,500/हेक्टेयर — बाढ़/सूखे से फसल नुकसान पर',
    category: 'financial',
    eligibility_hi: 'बिहार के किसान जिनकी फसल को प्राकृतिक आपदा से नुकसान हुआ हो।',
    eligibility_en: 'Bihar farmers whose crops were damaged by natural disasters.',
    eligibility_checks: { has_land: true, state: 'Bihar' },
    documents: ['Aadhaar Card', 'Land Records', 'Bank Account', 'DBT Registration'],
    apply_url: 'https://dbtagriculture.bihar.gov.in',
    helpline: '0612-2233555',
    is_active: true,
    deadline: 'After calamity declaration — 30 days',
    icon: '🌊',
    states: ['Bihar']
  },
  {
    id: 12,
    name_hi: 'प्रधानमंत्री किसान मानधन योजना (PM-KMY)',
    name_en: 'PM Kisan Maandhan Yojana — Pension',
    description_hi: 'छोटे किसानों के लिए पेंशन योजना — 60 वर्ष के बाद ₹3,000/माह। केवल ₹55-200/माह प्रीमियम।',
    description_en: 'Pension scheme — ₹3,000/month after age 60. Only ₹55-200/month premium.',
    benefit: '₹3,000/month pension after age 60',
    benefit_hi: '60 साल के बाद ₹3,000/माह पेंशन — सरकार भी बराबर देती है',
    category: 'pension',
    eligibility_hi: '18-40 आयु के किसान जिनके पास 2 हेक्टेयर तक भूमि है।',
    eligibility_en: 'Farmers aged 18-40 with up to 2 hectares of land.',
    eligibility_checks: { has_land: true, age_min: 18, age_max: 40, land_max_hectares: 2 },
    documents: ['Aadhaar Card', 'Bank Account', 'Land Records'],
    apply_url: 'https://pmkmy.gov.in',
    helpline: '1800-267-6888',
    is_active: true,
    deadline: 'Year-round',
    icon: '👴',
    states: 'all'
  }
];

// Eligibility quick-check logic
function checkEligibility(scheme, farmerProfile) {
  const checks = scheme.eligibility_checks || {};
  const issues = [];
  const passed = [];

  if (checks.has_land) {
    if (farmerProfile.has_land) passed.push('भूमि स्वामित्व ✅');
    else issues.push('भूमि स्वामित्व नहीं ❌');
  }
  if (checks.land_max_hectares && farmerProfile.land_hectares > checks.land_max_hectares) {
    issues.push(`भूमि ${checks.land_max_hectares} हेक्टेयर से अधिक है ❌`);
  } else if (checks.land_max_hectares) {
    passed.push(`भूमि सीमा के अंदर ✅`);
  }
  if (checks.state && farmerProfile.state && checks.state !== farmerProfile.state) {
    issues.push(`यह योजना केवल ${checks.state} के लिए है ❌`);
  }
  if (checks.income_limit && farmerProfile.annual_income > checks.income_limit) {
    issues.push(`आय सीमा से अधिक ❌`);
  }
  if (checks.age_min && farmerProfile.age < checks.age_min) {
    issues.push(`आयु ${checks.age_min} वर्ष से कम है ❌`);
  }
  if (checks.age_max && farmerProfile.age > checks.age_max) {
    issues.push(`आयु ${checks.age_max} वर्ष से अधिक है ❌`);
  }
  if (checks.excluded && farmerProfile.excluded_categories) {
    const hit = checks.excluded.find(ex => farmerProfile.excluded_categories.includes(ex));
    if (hit) issues.push(`${hit} श्रेणी में — पात्र नहीं ❌`);
  }

  return { eligible: issues.length === 0, passed, issues };
}

// GET /api/govt-schemes
exports.getAllSchemes = async (req, res) => {
  try {
    const { category, search, state } = req.query;
    let schemes = SCHEMES.filter(s => s.is_active);

    if (category && category !== 'all') {
      schemes = schemes.filter(s => s.category === category);
    }
    if (state) {
      schemes = schemes.filter(s => s.states === 'all' || (Array.isArray(s.states) && s.states.includes(state)));
    }
    if (search) {
      const q = search.toLowerCase();
      schemes = schemes.filter(s =>
        s.name_hi.toLowerCase().includes(q) ||
        s.name_en.toLowerCase().includes(q) ||
        s.description_hi.toLowerCase().includes(q)
      );
    }

    res.json({
      success: true,
      schemes,
      total: schemes.length,
      categories: [
        { id: 'all', label_hi: 'सभी', label_en: 'All' },
        { id: 'financial', label_hi: 'आर्थिक सहायता', label_en: 'Financial Aid' },
        { id: 'insurance', label_hi: 'बीमा', label_en: 'Insurance' },
        { id: 'credit', label_hi: 'ऋण', label_en: 'Credit' },
        { id: 'soil', label_hi: 'मिट्टी', label_en: 'Soil' },
        { id: 'irrigation', label_hi: 'सिंचाई', label_en: 'Irrigation' },
        { id: 'machinery', label_hi: 'यंत्र', label_en: 'Machinery' },
        { id: 'organic', label_hi: 'जैविक', label_en: 'Organic' },
        { id: 'market', label_hi: 'बाजार', label_en: 'Market' },
        { id: 'pension', label_hi: 'पेंशन', label_en: 'Pension' },
        { id: 'development', label_hi: 'विकास', label_en: 'Development' },
      ]
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch schemes' });
  }
};

// GET /api/govt-schemes/:id
exports.getSchemeById = async (req, res) => {
  try {
    const scheme = SCHEMES.find(s => s.id === Number.parseInt(req.params.id));
    if (!scheme) return res.status(404).json({ success: false, message: 'Scheme not found' });
    res.json({ success: true, scheme });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch scheme' });
  }
};

// POST /api/govt-schemes/eligibility-check
exports.checkEligibility = async (req, res) => {
  try {
    const { has_land = true, land_hectares = 1, state, annual_income, age, excluded_categories = [] } = req.body;
    const profile = { has_land, land_hectares, state, annual_income, age, excluded_categories };

    const results = SCHEMES.filter(s => s.is_active).map(scheme => {
      const result = checkEligibility(scheme, profile);
      return {
        id: scheme.id,
        name_hi: scheme.name_hi,
        name_en: scheme.name_en,
        icon: scheme.icon,
        benefit: scheme.benefit_hi,
        category: scheme.category,
        eligible: result.eligible,
        passed: result.passed,
        issues: result.issues,
        apply_url: scheme.apply_url,
        helpline: scheme.helpline
      };
    });

    const eligible = results.filter(r => r.eligible);
    const ineligible = results.filter(r => !r.eligible);

    res.json({
      success: true,
      profile,
      eligible_schemes: eligible,
      ineligible_schemes: ineligible,
      eligible_count: eligible.length,
      message_hi: `आप ${eligible.length} सरकारी योजनाओं के लिए पात्र हैं!`,
      message_en: `You are eligible for ${eligible.length} government schemes!`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Eligibility check failed' });
  }
};

// POST /api/govt-schemes/:id/save
exports.saveScheme = async (req, res) => {
  try {
    const userId = req.user.id;
    const schemeId = Number.parseInt(req.params.id);

    await pool.query(`
      INSERT INTO saved_schemes (user_id, scheme_id, saved_at)
      VALUES ($1, $2, NOW())
      ON CONFLICT (user_id, scheme_id) DO NOTHING
    `, [userId, schemeId]).catch(() => {});

    res.json({ success: true, message: 'Scheme saved' });
  } catch (error) {
    res.json({ success: true, message: 'Scheme noted' });
  }
};

// GET /api/govt-schemes/deadlines — Upcoming deadlines
exports.getDeadlines = async (_req, res) => {
  try {
    const upcoming = SCHEMES
      .filter(s => s.is_active && s.deadline && s.deadline !== 'Year-round')
      .map(s => ({ id: s.id, name_hi: s.name_hi, icon: s.icon, deadline: s.deadline, helpline: s.helpline }));

    res.json({
      success: true,
      deadlines: upcoming,
      note_hi: 'समय सीमा से पहले आवेदन करें — आधिकारिक साइट पर तारीख जांचें।'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch deadlines' });
  }
};
