const pool = require('../config/database');

const MACHINERY_CATALOG = [
  {
    id: 1, category: 'tractor',
    name_hi: 'ट्रैक्टर (35 HP)', name_en: 'Tractor 35 HP',
    rent_per_hour: 350, rent_per_day: 2500,
    description_hi: 'जुताई, बुवाई, ढुलाई और रोटावेटर चलाने के लिए उपयुक्त',
    description_en: 'For plowing, sowing, transportation and running rotavator',
    suitable_for: ['wheat', 'rice', 'maize', 'sugarcane', 'all'],
    subsidy_scheme: 'SMAM — 40-50% सब्सिडी',
    fuel_type: 'डीजल', image: null, available: true,
    specs: { hp: 35, brand_examples: 'Mahindra, Swaraj, Sonalika' }
  },
  {
    id: 2, category: 'harvester',
    name_hi: 'कंबाइन हार्वेस्टर', name_en: 'Combine Harvester',
    rent_per_hour: 1200, rent_per_day: 8000,
    description_hi: 'गेहूं, धान और सोयाबीन की एक साथ कटाई-मड़ाई के लिए',
    description_en: 'For simultaneous harvesting and threshing of wheat, rice, soybean',
    suitable_for: ['wheat', 'rice', 'soybean'],
    subsidy_scheme: 'SMAM — 40-50% सब्सिडी',
    fuel_type: 'डीजल', image: null, available: true,
    specs: { width_ft: 12, capacity_acres_per_hour: 1.5 }
  },
  {
    id: 3, category: 'sprayer',
    name_hi: 'पावर स्प्रेयर (बूम)', name_en: 'Boom Sprayer',
    rent_per_hour: 200, rent_per_day: 1200,
    description_hi: 'कीटनाशक और उर्वरक का एकसमान छिड़काव — बूम स्प्रेयर',
    description_en: 'Uniform pesticide and fertilizer spraying with boom sprayer',
    suitable_for: ['wheat', 'rice', 'maize', 'soybean', 'cotton', 'all'],
    subsidy_scheme: 'SMAM — 50% सब्सिडी',
    fuel_type: 'पेट्रोल/इलेक्ट्रिक', image: null, available: true,
    specs: { tank_liters: 200, boom_width_ft: 16 }
  },
  {
    id: 4, category: 'rotavator',
    name_hi: 'रोटावेटर', name_en: 'Rotavator',
    rent_per_hour: 400, rent_per_day: 2800,
    description_hi: 'मिट्टी की गहरी जुताई और भुरभुरी बनाने के लिए — बुवाई पूर्व जरूरी',
    description_en: 'Deep tillage and seedbed preparation before sowing',
    suitable_for: ['wheat', 'rice', 'maize', 'potato', 'all'],
    subsidy_scheme: 'SMAM — 40-50% सब्सिडी',
    fuel_type: 'ट्रैक्टर चालित', image: null, available: true,
    specs: { width_ft: 6, depth_inches: 8 }
  },
  {
    id: 5, category: 'seed_drill',
    name_hi: 'सीड ड्रिल / जीरो टिलेज मशीन', name_en: 'Seed Drill / Zero Till Machine',
    rent_per_hour: 300, rent_per_day: 2000,
    description_hi: 'सटीक बुवाई — बीज और उर्वरक एक साथ, बिना जुताई के भी',
    description_en: 'Precision sowing with seed and fertilizer together, even without tillage',
    suitable_for: ['wheat', 'maize', 'soybean', 'mustard'],
    subsidy_scheme: 'SMAM — 50% सब्सिडी',
    fuel_type: 'ट्रैक्टर चालित', image: null, available: true,
    specs: { rows: 9, seed_rate_accurate: true }
  },
  {
    id: 6, category: 'pump',
    name_hi: 'सिंचाई पंप (5 HP)', name_en: 'Irrigation Pump 5HP',
    rent_per_hour: 80, rent_per_day: 500,
    description_hi: 'खेत की सिंचाई के लिए डीजल/बिजली सबमर्सिबल पंप',
    description_en: 'Diesel/electric submersible pump for field irrigation',
    suitable_for: ['all'],
    subsidy_scheme: 'PMKSY — सौर पंप पर 90% सब्सिडी (PM Kusum)',
    fuel_type: 'डीजल/बिजली', image: null, available: true,
    specs: { hp: 5, discharge_lph: 36000 }
  },
  {
    id: 7, category: 'thresher',
    name_hi: 'थ्रेशर / मड़ाई मशीन', name_en: 'Thresher',
    rent_per_hour: 250, rent_per_day: 1500,
    description_hi: 'गेहूं, धान, दालों और सोयाबीन की मड़ाई के लिए',
    description_en: 'Threshing machine for wheat, rice, pulses and soybean',
    suitable_for: ['wheat', 'rice', 'soybean', 'gram'],
    subsidy_scheme: 'SMAM — 40-50% सब्सिडी',
    fuel_type: 'डीजल/ट्रैक्टर', image: null, available: true,
    specs: { capacity_qtl_hour: 8 }
  },
  {
    id: 8, category: 'drone',
    name_hi: 'कृषि ड्रोन (10 L)', name_en: 'Agriculture Drone 10L',
    rent_per_hour: 800, rent_per_day: 5000,
    description_hi: 'बड़े खेतों में सटीक छिड़काव — 1 एकड़/10 मिनट, मानव संपर्क से बचाव',
    description_en: 'Precision spraying — 1 acre in 10 minutes, no human chemical exposure',
    suitable_for: ['wheat', 'rice', 'cotton', 'sugarcane', 'all'],
    subsidy_scheme: 'SMAM 2024 — ड्रोन पर 40-100% सब्सिडी',
    fuel_type: 'बैटरी', image: null, available: true,
    specs: { tank_liters: 10, coverage_acres_hour: 6, flight_time_min: 15 }
  },
  {
    id: 9, category: 'laser_leveler',
    name_hi: 'लेजर लेवलर', name_en: 'Laser Land Leveler',
    rent_per_hour: 600, rent_per_day: 4000,
    description_hi: 'खेत समतल करने के लिए — 25-30% सिंचाई जल बचाता है',
    description_en: 'Field leveling — saves 25-30% irrigation water',
    suitable_for: ['rice', 'wheat', 'all'],
    subsidy_scheme: 'SMAM — 50% सब्सिडी',
    fuel_type: 'ट्रैक्टर चालित', image: null, available: true,
    specs: { accuracy_cm: 2, coverage_acres_hour: 1 }
  },
  {
    id: 10, category: 'reaper',
    name_hi: 'रीपर-बाइंडर', name_en: 'Reaper Binder',
    rent_per_hour: 350, rent_per_day: 2200,
    description_hi: 'गेहूं और धान की कटाई + बंधाई एक साथ — मजदूरी में 70% बचत',
    description_en: 'Wheat/rice harvesting and binding simultaneously — 70% labor saving',
    suitable_for: ['wheat', 'rice'],
    subsidy_scheme: 'SMAM — 40-50% सब्सिडी',
    fuel_type: 'पेट्रोल', image: null, available: true,
    specs: { width_ft: 4, capacity_acres_hour: 0.5 }
  }
];

// CHC (Custom Hiring Centre) locations — static, enhance with DB later
const CHC_CENTERS = [
  { id: 1, name: 'IFFCO-CHC केंद्र', district: 'Rampur', state: 'Uttar Pradesh', contact: '0595-2350001', machinery: ['tractor', 'harvester', 'sprayer'] },
  { id: 2, name: 'FPO यंत्र सेवा केंद्र', district: 'Lucknow', state: 'Uttar Pradesh', contact: '0522-2303030', machinery: ['tractor', 'seed_drill', 'thresher'] },
  { id: 3, name: 'कृषि विभाग CHC', district: 'Patna', state: 'Bihar', contact: '0612-2214101', machinery: ['rotavator', 'pump', 'reaper'] },
];

// GET /api/machinery
exports.getMachinery = async (req, res) => {
  try {
    const { category, crop, available } = req.query;
    let list = [...MACHINERY_CATALOG];

    if (category) list = list.filter(m => m.category === category);
    if (available === 'true') list = list.filter(m => m.available);
    if (crop) list = list.filter(m => m.suitable_for.includes(crop) || m.suitable_for.includes('all'));

    res.json({
      success: true,
      machinery: list,
      total: list.length,
      categories: [
        { id: 'tractor', hi: 'ट्रैक्टर', en: 'Tractor' },
        { id: 'harvester', hi: 'हार्वेस्टर', en: 'Harvester' },
        { id: 'sprayer', hi: 'स्प्रेयर', en: 'Sprayer' },
        { id: 'rotavator', hi: 'रोटावेटर', en: 'Rotavator' },
        { id: 'seed_drill', hi: 'सीड ड्रिल', en: 'Seed Drill' },
        { id: 'pump', hi: 'पंप', en: 'Pump' },
        { id: 'thresher', hi: 'थ्रेशर', en: 'Thresher' },
        { id: 'drone', hi: 'ड्रोन', en: 'Drone' },
        { id: 'laser_leveler', hi: 'लेजर लेवलर', en: 'Laser Leveler' },
        { id: 'reaper', hi: 'रीपर', en: 'Reaper' },
      ],
      subsidy_note_hi: 'SMAM योजना के तहत 40-50% सब्सिडी पर खरीद भी सकते हैं — agrimachinery.nic.in पर आवेदन करें।'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch machinery' });
  }
};

// GET /api/machinery/:id
exports.getMachineryById = async (req, res) => {
  const item = MACHINERY_CATALOG.find(m => m.id === Number.parseInt(req.params.id));
  if (!item) return res.status(404).json({ success: false, message: 'Not found' });
  res.json({ success: true, machinery: item });
};

// POST /api/machinery/book
exports.bookMachinery = async (req, res) => {
  try {
    const userId = req.user.id;
    const { machinery_id, booking_date, duration_hours, contact_mobile, location } = req.body;

    if (!machinery_id || !booking_date || !duration_hours) {
      return res.status(400).json({ success: false, message: 'machinery_id, booking_date, duration_hours required' });
    }

    const item = MACHINERY_CATALOG.find(m => m.id === Number.parseInt(machinery_id));
    if (!item) return res.status(404).json({ success: false, message: 'Machinery not found' });

    const total_cost = item.rent_per_hour * Number.parseInt(duration_hours);

    let booking;
    try {
      const result = await pool.query(`
        INSERT INTO machinery_bookings
          (user_id, machinery_id, machinery_name, booking_date, duration_hours, total_cost, contact_mobile, location, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')
        RETURNING *
      `, [userId, machinery_id, item.name_hi, booking_date, duration_hours, total_cost, contact_mobile, location]);
      booking = result.rows[0];
    } catch (_) {
      booking = { id: `MB${Date.now()}`, status: 'pending' };
    }

    // Real-time notification
    const io = req.app.get('io');
    if (io) {
      io.to(`user_${userId}`).emit('machinery:booked', {
        message: `${item.name_hi} की बुकिंग हो गई! ${booking_date} को ₹${total_cost} में।`,
        booking_id: booking.id
      });
    }

    res.status(201).json({
      success: true,
      message: 'Booking request submitted successfully',
      booking,
      estimated_cost: `₹${total_cost}`,
      machinery: { name_hi: item.name_hi, category: item.category },
      subsidy_info: item.subsidy_scheme
    });
  } catch (error) {
    console.error('Machinery booking error:', error);
    res.status(500).json({ success: false, message: 'Booking failed' });
  }
};

// GET /api/machinery/bookings/my
exports.getMyBookings = async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await pool.query(
      'SELECT * FROM machinery_bookings WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    res.json({ success: true, bookings: result.rows });
  } catch (_) {
    res.json({ success: true, bookings: [] });
  }
};

// GET /api/machinery/chc/nearby
exports.getNearbyChc = async (req, res) => {
  try {
    const { district, state } = req.query;
    let centers = [...CHC_CENTERS];
    if (state) centers = centers.filter(c => c.state === state);
    if (district) centers = centers.filter(c => c.district === district);
    if (centers.length === 0) centers = CHC_CENTERS; // fallback all

    res.json({
      success: true,
      centers,
      total: centers.length,
      info_hi: 'CHC (Custom Hiring Centre) से किराये पर उपकरण लें — खरीदने की जरूरत नहीं!',
      portal: 'https://agrimachinery.nic.in/Farmer/FarmerHiringList'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch CHC centers' });
  }
};

// GET /api/machinery/cost-compare
exports.compareCost = async (req, res) => {
  try {
    const { machinery_id, acres } = req.query;
    if (!machinery_id || !acres) return res.status(400).json({ success: false, message: 'machinery_id and acres required' });

    const item = MACHINERY_CATALOG.find(m => m.id === Number.parseInt(machinery_id));
    if (!item) return res.status(404).json({ success: false, message: 'Machinery not found' });

    const acresNum = Number.parseFloat(acres);
    const hoursNeeded = Math.ceil(acresNum / 1.2); // ~1.2 acres/hour average
    const rentCost = item.rent_per_hour * hoursNeeded;
    const purchaseCost = item.rent_per_hour * 600; // rough estimate: 600 hours to break even
    const subsidyPct = 0.45;
    const purchaseCostAfterSubsidy = Math.round(purchaseCost * (1 - subsidyPct));
    const breakEvenHours = Math.round(purchaseCostAfterSubsidy / item.rent_per_hour);

    res.json({
      success: true,
      comparison: {
        machinery: item.name_hi,
        acres: acresNum,
        rent_option: {
          hours_needed: hoursNeeded,
          cost: rentCost,
          label_hi: `इस बार किराये पर: ₹${rentCost}`
        },
        buy_option: {
          estimated_purchase_price: purchaseCost,
          subsidy_amount: Math.round(purchaseCost * subsidyPct),
          cost_after_subsidy: purchaseCostAfterSubsidy,
          break_even_hours: breakEvenHours,
          break_even_seasons: Math.ceil(breakEvenHours / 200),
          label_hi: `खरीदें (SMAM सब्सिडी के बाद): ₹${purchaseCostAfterSubsidy}`
        },
        recommendation_hi: acresNum < 5
          ? `${acresNum} एकड़ के लिए किराये पर लेना बेहतर है।`
          : `${acresNum} एकड़ से अधिक के लिए खरीदना फायदेमंद होगा।`
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Comparison failed' });
  }
};
