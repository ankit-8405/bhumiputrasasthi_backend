const axios = require('axios');
const pool = require('../config/database');

const DATA_GOV_API = 'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070';
const DATA_GOV_KEY = process.env.DATA_GOV_API_KEY || '579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b';

class MandiService {
  static async getMandiPrices(commodity, state, district) {
    try {
      // Check DB cache (last 6 hours)
      const cached = await this.getCachedPrices(commodity, state, district);
      if (cached.length > 0) return cached;

      // Fetch from real API
      const prices = await this.fetchFromAPI(commodity, state, district);
      if (prices.length > 0) {
        await this.savePrices(prices);
        return prices;
      }

      // Fallback to mock
      return this.getMockPrices(commodity, state, district);
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('Mandi Service Error:', error.message);
      return this.getMockPrices(commodity, state, district);
    }
  }

  static async fetchFromAPI(commodity, state, district) {
    try {
      const params = {
        'api-key': DATA_GOV_KEY,
        format: 'json',
        limit: 20,
        offset: 0,
        'filters[commodity]': commodity,
      };
      if (state) params['filters[state]'] = state;
      if (district) params['filters[district]'] = district;

      const response = await axios.get(DATA_GOV_API, { params, timeout: 8000 });
      const records = response.data?.records || [];

      return records.map(r => ({
        commodity: r.commodity || commodity,
        market_name: r.market || `${r.district || district} Mandi`,
        state: r.state || state || 'Unknown',
        district: r.district || district || 'Unknown',
        min_price: parseFloat(r.min_price) || 0,
        max_price: parseFloat(r.max_price) || 0,
        modal_price: parseFloat(r.modal_price) || 0,
        price_date: r.arrival_date || new Date().toISOString().split('T')[0]
      })).filter(r => r.modal_price > 0);
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('Agmarknet API Error:', error.message);
      return [];
    }
  }

  static async getCachedPrices(commodity, state, district) {
    try {
      let query = `SELECT * FROM mandi_prices WHERE commodity ILIKE $1 AND price_date >= CURRENT_DATE - INTERVAL '6 hours'`;
      const params = [`%${commodity}%`];
      let i = 2;
      if (state) { query += ` AND state ILIKE $${i++}`; params.push(`%${state}%`); }
      if (district) { query += ` AND district ILIKE $${i++}`; params.push(`%${district}%`); }
      query += ' ORDER BY price_date DESC LIMIT 20';
      const result = await pool.query(query, params);
      return result.rows;
    } catch (e) { return []; }
  }

  static async savePrices(prices) {
    for (const price of prices) {
      try {
        await pool.query(
          `INSERT INTO mandi_prices (commodity, market_name, state, district, min_price, max_price, modal_price, price_date)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING`,
          [price.commodity, price.market_name, price.state, price.district,
           price.min_price, price.max_price, price.modal_price, price.price_date]
        );
      } catch (e) {}
    }
  }

  static async getPriceTrend(commodity, state, days = 7) {
    try {
      const result = await pool.query(
        `SELECT price_date, ROUND(AVG(modal_price)::numeric,0) as avg_price,
                MIN(min_price) as lowest, MAX(max_price) as highest
         FROM mandi_prices WHERE commodity ILIKE $1 ${state ? 'AND state ILIKE $2' : ''}
         AND price_date >= CURRENT_DATE - INTERVAL '${days} days'
         GROUP BY price_date ORDER BY price_date DESC`,
        state ? [`%${commodity}%`, `%${state}%`] : [`%${commodity}%`]
      );
      if (result.rows.length > 0) return result.rows;
      // Fallback: generate mock trend from base price
      return this.getMockTrend(commodity, days);
    } catch (e) { return this.getMockTrend(commodity, days); }
  }

  static getMockTrend(commodity, days) {
    const base = this.getBasePriceForCommodity(commodity);
    const trend = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const variation = (Math.random() - 0.5) * 200;
      trend.push({
        price_date: date.toISOString().split('T')[0],
        avg_price: Math.round(base + variation),
        lowest: Math.round(base + variation - 50),
        highest: Math.round(base + variation + 80)
      });
    }
    return trend;
  }

  static getSellingAdvice(trend) {
    if (!trend || trend.length < 2) return { advice: 'hold', message: 'Abhi data kam hai, wait karein', confidence: 'low' };
    const latest = parseFloat(trend[0].avg_price);
    const previous = parseFloat(trend[1]?.avg_price || latest);
    const weekAgo = parseFloat(trend[trend.length - 1]?.avg_price || latest);
    const recentChange = ((latest - previous) / previous) * 100;
    const weekChange = ((latest - weekAgo) / weekAgo) * 100;
    if (recentChange > 2 && weekChange > 5) return { advice: 'hold', message: '📈 Bhav badh raha hai - 2-3 din wait karein', confidence: 'high', change: `+${weekChange.toFixed(1)}%` };
    if (recentChange < -2 && weekChange < -3) return { advice: 'sell', message: '📉 Bhav gir raha hai - jaldi bechein', confidence: 'high', change: `${weekChange.toFixed(1)}%` };
    if (latest >= weekAgo * 1.05) return { advice: 'sell', message: '✅ Achha bhav hai - bech sakte hain', confidence: 'medium', change: `+${weekChange.toFixed(1)}%` };
    return { advice: 'hold', message: '⏳ Thoda wait karein, bhav stable hai', confidence: 'medium', change: `${weekChange.toFixed(1)}%` };
  }

  static getMockPrices(commodity = 'Gehun', state = 'Uttar Pradesh', district = 'Rampur') {
    const base = this.getBasePriceForCommodity(commodity);
    const today = new Date().toISOString().split('T')[0];
    const mandis = [district || 'Rampur', 'Moradabad', 'Bareilly', 'Lucknow', 'Agra'];
    return mandis.map((m, i) => ({
      commodity, market_name: `${m} Mandi`, state: state || 'Uttar Pradesh',
      district: m, min_price: base - 50 + i * 10, max_price: base + 100 + i * 5,
      modal_price: base + (i * 15) - 20, price_date: today
    }));
  }

  static getBasePriceForCommodity(commodity) {
    const key = (commodity || '').toLowerCase().replace(/\s+/g, '');
    const prices = {
      gehun: 2200, wheat: 2200, dhan: 2100, rice: 2100, chawal: 2100,
      makka: 1800, maize: 1800, arhar: 6500, tur: 6500, chana: 5200,
      gram: 5200, soyabean: 4200, sarson: 5500, mustard: 5500,
      aloo: 1200, potato: 1200, pyaz: 2500, onion: 2500,
      tamatar: 1800, tomato: 1800, gajar: 2000, carrot: 2000,
      moong: 7000, urad: 7500, bajra: 2100, jowar: 2300
    };
    for (const [k, v] of Object.entries(prices)) {
      if (key.includes(k)) return v;
    }
    return 2000;
  }

  static async getNearbyMandis(district, state) {
    try {
      const result = await pool.query(
        `SELECT DISTINCT market_name, district, state FROM mandi_prices
         WHERE state ILIKE $1 ${district ? 'AND (district ILIKE $2 OR market_name ILIKE $2)' : ''}
         ORDER BY market_name LIMIT 10`,
        district ? [`%${state}%`, `%${district}%`] : [`%${state}%`]
      );
      if (result.rows.length > 0) return result.rows;
      return [
        { market_name: `${district} Mandi`, district, state },
        { market_name: 'Moradabad Mandi', district: 'Moradabad', state },
        { market_name: 'Bareilly Mandi', district: 'Bareilly', state }
      ];
    } catch (e) { return []; }
  }
}

module.exports = MandiService;
