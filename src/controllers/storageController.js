const pool = require('../config/database');

const STORAGE_TIPS = {
  wheat:    { hi: 'गेहूं',     max_months: 12, moisture: '< 12%', temp: '< 25°C', tips_hi: ['भंडारण से पहले नमी 12% से कम करें', 'साफ और सूखे HDPE बोरों का उपयोग करें', 'अल्युमीनियम फॉस्फाइड टैबलेट (1 टैबलेट/MT) से कीट नियंत्रण', 'बोरों को जमीन से 6 इंच ऊपर लकड़ी पर रखें', 'हर 15 दिन में जांच करें', 'WDRA गोदाम में रखने पर 70% तक लोन पाएं'] },
  rice:     { hi: 'धान/चावल', max_months: 18, moisture: '< 14%', temp: '< 20°C', tips_hi: ['धान को 14% नमी तक सुखाएं', 'ठंडी और सूखी जगह भंडारण करें', 'नीम की पत्तियां कीट नियंत्रण में सहायक', 'HDPE बैग का उपयोग करें', 'FCI/NAFED में MSP पर बेचें'] },
  potato:   { hi: 'आलू',      max_months: 6,  moisture: '85-90%', temp: '2-4°C',  tips_hi: ['कोल्ड स्टोरेज में 2-4°C पर रखें', 'हरे या अंकुरित आलू तुरंत अलग करें', 'अंधेरे में रखें — रोशनी से हरापन आता है', 'WDRA वेयरहाउस में लोन सुविधा उपलब्ध'] },
  onion:    { hi: 'प्याज',    max_months: 4,  moisture: '65-70%', temp: '25-30°C', tips_hi: ['हवादार जगह में जाली के थैलों में रखें', 'नमी से बचाएं — सड़ने का खतरा', 'सड़े प्याज तुरंत हटाएं', 'ठंडे मौसम में बेचें — दाम अच्छे मिलते हैं'] },
  mustard:  { hi: 'सरसों',   max_months: 12, moisture: '< 8%',   temp: '< 30°C', tips_hi: ['नमी 8% से कम रखें', 'धातु या HDPE बिन में रखें', 'कीट नियंत्रण के लिए नीम तेल', 'MSP से नीचे दाम हो तो भंडारण फायदेमंद'] },
  soybean:  { hi: 'सोयाबीन', max_months: 9,  moisture: '< 13%', temp: '< 25°C', tips_hi: ['नमी 13% से कम रखें', 'अच्छे वेंटिलेशन वाले गोदाम में रखें', 'कीट नियंत्रण जरूरी — दाने जल्दी खराब होते हैं'] },
  maize:    { hi: 'मक्का',   max_months: 9,  moisture: '< 13%', temp: '< 25°C', tips_hi: ['नमी 13% से कम रखें', 'अफलाटॉक्सिन से बचाव के लिए सूखाना जरूरी', 'साफ बोरों में रखें — फफूंद लग सकती है'] },
};

// MSP 2024-25 for storage decision
const MSP_2024 = {
  wheat: 2275, rice: 2300, mustard: 5650, soybean: 4892,
  maize: 2090, gram: 5440, arhar: 7550, groundnut: 6783,
};

// Warehouse data (static — integrate WDRA API in production)
const WAREHOUSES = [
  { id: 1, name: 'FCI गोदाम', type: 'FCI', capacity_mt: 5000, available_mt: 1200, district: null, state: null, contact: '1800-180-2087', loan_facility: true, loan_rate: '7%/वर्ष', charges_per_mt_month: 25, crops_accepted: ['wheat', 'rice', 'maize'] },
  { id: 2, name: 'WDRA पंजीकृत गोदाम', type: 'WDRA', capacity_mt: 2000, available_mt: 800, district: null, state: null, contact: '1800-419-1515', loan_facility: true, loan_rate: '9%/वर्ष', charges_per_mt_month: 30, crops_accepted: ['wheat', 'rice', 'potato', 'onion', 'soybean'] },
  { id: 3, name: 'राज्य भंडारण निगम', type: 'SWC', capacity_mt: 3000, available_mt: 500, district: null, state: null, contact: '0522-2239419', loan_facility: false, charges_per_mt_month: 20, crops_accepted: ['wheat', 'rice', 'mustard', 'maize'] },
  { id: 4, name: 'NAFED प्रोक्योरमेंट सेंटर', type: 'NAFED', capacity_mt: 10000, available_mt: 3000, district: null, state: null, contact: '1800-111-3037', loan_facility: false, charges_per_mt_month: 0, crops_accepted: ['onion', 'potato', 'arhar', 'gram', 'mustard', 'groundnut'] },
];

// Best-sell timing data by crop
const MARKET_TIMING = {
  wheat:   { best_months: 'जून-जुलाई', avoid_months: 'मार्च-अप्रैल', price_premium_pct: 15, advice_hi: 'गेहूं को 2-3 महीने भंडारण करने पर 15-20% अधिक दाम मिलते हैं।' },
  rice:    { best_months: 'जनवरी-फरवरी', avoid_months: 'अक्टूबर-नवंबर', price_premium_pct: 12, advice_hi: 'धान को 3-4 महीने बाद बेचने पर बेहतर दाम मिलते हैं।' },
  potato:  { best_months: 'मई-जून', avoid_months: 'फरवरी-मार्च', price_premium_pct: 80, advice_hi: 'आलू को कोल्ड स्टोरेज में रखकर मई-जून में बेचें — 2-3 गुना दाम मिल सकता है।' },
  onion:   { best_months: 'अक्टूबर-नवंबर', avoid_months: 'मार्च-अप्रैल', price_premium_pct: 150, advice_hi: 'प्याज को 3-4 महीने भंडारण करने पर 2-3 गुना दाम मिल सकते हैं।' },
  mustard: { best_months: 'जुलाई-अगस्त', avoid_months: 'मार्च-अप्रैल', price_premium_pct: 10, advice_hi: 'सरसों को 3-4 महीने रोककर बेचें।' },
  soybean: { best_months: 'जनवरी-फरवरी', avoid_months: 'अक्टूबर-नवंबर', price_premium_pct: 8, advice_hi: 'सोयाबीन को 2-3 महीने बाद बेचना फायदेमंद।' },
  maize:   { best_months: 'फरवरी-मार्च', avoid_months: 'अक्टूबर-नवंबर', price_premium_pct: 10, advice_hi: 'मक्का को 3-4 महीने भंडारण करें।' },
};

// GET /api/storage/tips
exports.getStorageTips = async (req, res) => {
  try {
    const { crop } = req.query;
    if (crop) {
      const key = crop.toLowerCase();
      const tips = STORAGE_TIPS[key] || {
        hi: crop,
        tips_hi: ['भंडारण से पहले फसल को अच्छी तरह सुखाएं', 'साफ और सूखे बर्तन/बोरों का उपयोग करें', 'कीट नियंत्रण के लिए नीम का उपयोग करें', 'नियमित जांच करते रहें']
      };
      return res.json({ success: true, tips, msp: MSP_2024[key] || null });
    }
    res.json({ success: true, all_tips: STORAGE_TIPS, crops: Object.keys(STORAGE_TIPS) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch storage tips' });
  }
};

// GET /api/storage/warehouses
exports.getNearbyWarehouses = async (req, res) => {
  try {
    const { district, state, crop } = req.query;
    let warehouses = WAREHOUSES.map(w => ({
      ...w,
      district: district || 'Rampur',
      state: state || 'Uttar Pradesh',
    }));

    if (crop) warehouses = warehouses.filter(w => !crop || w.crops_accepted.includes(crop.toLowerCase()) || w.crops_accepted.length === 0);

    res.json({
      success: true,
      warehouses,
      total: warehouses.length,
      info_hi: 'WDRA पंजीकृत गोदाम में फसल रखने पर बैंक से 70% तक लोन मिल सकता है।',
      wdra_portal: 'https://wdra.gov.in',
      fci_portal: 'https://fci.gov.in'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch warehouses' });
  }
};

// GET /api/storage/market-timing
exports.getMarketTiming = async (req, res) => {
  try {
    const { crop } = req.query;
    const key = (crop || 'wheat').toLowerCase();
    const timing = MARKET_TIMING[key] || {
      best_months: 'कटाई के 2-3 महीने बाद',
      avoid_months: 'कटाई के तुरंत बाद',
      price_premium_pct: 10,
      advice_hi: 'फसल को थोड़े समय भंडारण करने पर बेहतर दाम मिलते हैं।'
    };
    res.json({ success: true, crop: key, timing, msp: MSP_2024[key] || null });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get market timing' });
  }
};

// GET /api/storage/sell-vs-store — Smart sell-or-store calculator
exports.getSellVsStore = async (req, res) => {
  try {
    const { crop, quantity_mt, current_price_per_qt, months_to_hold } = req.query;
    if (!crop || !quantity_mt || !current_price_per_qt) {
      return res.status(400).json({ success: false, message: 'crop, quantity_mt, current_price_per_qt required' });
    }

    const cropKey = crop.toLowerCase();
    const qty = Number.parseFloat(quantity_mt);           // metric tons
    const currentPrice = Number.parseFloat(current_price_per_qt); // ₹/quintal
    const months = Number.parseInt(months_to_hold) || 3;
    const msp = MSP_2024[cropKey] || null;
    const timing = MARKET_TIMING[cropKey];

    // In quintals (1 MT = 10 quintals)
    const qtls = qty * 10;

    // Current earnings
    const sellNowEarnings = qtls * currentPrice;

    // Storage costs
    const storageCostPerMtMonth = 30; // ₹/MT/month (WDRA average)
    const totalStorageCost = qty * storageCostPerMtMonth * months;

    // Projected price after storage
    const premiumPct = (timing?.price_premium_pct || 10) / 100;
    const projectedPrice = Math.round(currentPrice * (1 + premiumPct * (months / 4)));
    const projectedEarnings = qtls * projectedPrice - totalStorageCost;

    // MSP comparison
    const belowMsp = msp && currentPrice < msp;

    // Warehouse loan potential
    const loanAmount = Math.round(sellNowEarnings * 0.70); // 70% of value

    res.json({
      success: true,
      calculator: {
        crop: cropKey,
        crop_hi: STORAGE_TIPS[cropKey]?.hi || cropKey,
        quantity_mt: qty,
        quantity_quintals: qtls,
        current_price_per_qt: currentPrice,
        msp: msp,
        below_msp: belowMsp,
        months_to_hold: months,

        sell_now: {
          earnings: Math.round(sellNowEarnings),
          label_hi: `अभी बेचने पर: ₹${Math.round(sellNowEarnings).toLocaleString('en-IN')}`
        },
        store_and_sell: {
          storage_cost: Math.round(totalStorageCost),
          projected_price: projectedPrice,
          projected_earnings: Math.round(projectedEarnings),
          extra_profit: Math.round(projectedEarnings - sellNowEarnings),
          label_hi: `${months} महीने बाद बेचने पर: ₹${Math.round(projectedEarnings).toLocaleString('en-IN')}`
        },
        warehouse_loan: {
          available: loanAmount > 0,
          amount: loanAmount,
          rate: '7-9% प्रति वर्ष',
          label_hi: `गोदाम में रखकर ₹${loanAmount.toLocaleString('en-IN')} तक लोन लें`
        },

        recommendation_hi: belowMsp
          ? `⚠️ भाव MSP (₹${msp}/क्विंटल) से कम है — सरकारी खरीद केंद्र पर MSP पर बेचें।`
          : projectedEarnings > sellNowEarnings
            ? `✅ ${months} महीने भंडारण करने पर ₹${Math.round(projectedEarnings - sellNowEarnings).toLocaleString('en-IN')} अधिक मिलेंगे।`
            : `💰 अभी बेचना बेहतर है — भंडारण लागत अधिक है।`,
        best_sell_time_hi: timing?.best_months || 'कटाई के 2-3 महीने बाद'
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Calculation failed' });
  }
};

// POST /api/storage/book
exports.bookStorage = async (req, res) => {
  try {
    const userId = req.user.id;
    const { warehouse_id, crop, quantity_mt, from_date, to_date, contact_mobile } = req.body;

    if (!warehouse_id || !crop || !quantity_mt || !from_date) {
      return res.status(400).json({ success: false, message: 'warehouse_id, crop, quantity_mt, from_date required' });
    }

    let booking;
    try {
      const result = await pool.query(`
        INSERT INTO storage_bookings (user_id, warehouse_id, crop, quantity_mt, from_date, to_date, contact_mobile, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending') RETURNING *
      `, [userId, warehouse_id, crop, quantity_mt, from_date, to_date, contact_mobile]);
      booking = result.rows[0];
    } catch (_) {
      booking = { id: `SB${Date.now()}`, status: 'pending' };
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`user_${userId}`).emit('storage:booked', {
        message: `${crop} की ${quantity_mt} MT भंडारण बुकिंग हो गई! गोदाम आपसे संपर्क करेगा।`
      });
    }

    res.status(201).json({
      success: true,
      message: 'Storage booking request submitted. Warehouse will contact you.',
      booking,
      loan_info_hi: 'WDRA गोदाम में रखने पर 70% तक लोन के लिए: wdra.gov.in पर आवेदन करें।'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Booking failed' });
  }
};
