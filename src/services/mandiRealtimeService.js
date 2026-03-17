const MandiService = require('./mandiService');
const pool = require('../config/database');

class MandiRealtimeService {
  constructor(io) {
    this.io = io;
    this.updateInterval = null;
    this.priceCache = new Map();
    this.subscribers = new Map(); // userId -> { crops: [], state: '' }
  }

  /**
   * Start real-time price monitoring
   * Fetches prices every 5 minutes and broadcasts to connected clients
   */
  startRealtimeUpdates() {
    if (this.updateInterval) return;

    console.log('🔄 Starting real-time mandi price updates...');

    // Initial fetch
    this.fetchAndBroadcastPrices();

    // Update every 5 minutes
    this.updateInterval = setInterval(() => {
      this.fetchAndBroadcastPrices();
    }, 5 * 60 * 1000);
  }

  stopRealtimeUpdates() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
      console.log('⏹️  Stopped real-time mandi price updates');
    }
  }

  async fetchAndBroadcastPrices() {
    try {
      const states = ['Uttar Pradesh', 'Punjab', 'Haryana', 'Madhya Pradesh'];
      const crops = ['Gehun', 'Dhan', 'Makka', 'Sarson', 'Chana', 'Arhar'];

      for (const state of states) {
        for (const crop of crops) {
          const prices = await MandiService.getMandiPrices(crop, state);
          if (prices.length > 0) {
            const best = prices[0];
            const priceData = {
              crop,
              state,
              price: parseFloat(best.modal_price) || 0,
              market: best.market_name,
              date: best.price_date,
              timestamp: new Date().toISOString()
            };

            // Check if price changed
            const cacheKey = `${crop}_${state}`;
            const oldPrice = this.priceCache.get(cacheKey);
            
            if (!oldPrice || oldPrice.price !== priceData.price) {
              this.priceCache.set(cacheKey, priceData);
              
              // Broadcast price update
              this.io.emit('mandi:price_update', {
                crop,
                state,
                old_price: oldPrice?.price || null,
                new_price: priceData.price,
                change: oldPrice ? priceData.price - oldPrice.price : 0,
                change_percent: oldPrice ? (((priceData.price - oldPrice.price) / oldPrice.price) * 100).toFixed(2) : 0,
                market: priceData.market,
                timestamp: priceData.timestamp
              });

              // Check price alerts
              await this.checkPriceAlerts(crop, priceData.price);
            }
          }
        }
      }

      // Broadcast general update notification
      this.io.emit('mandi:refresh', {
        message: 'Prices updated',
        timestamp: new Date().toISOString(),
        cache_size: this.priceCache.size
      });

      console.log(`✅ Real-time update complete: ${this.priceCache.size} prices cached`);
    } catch (error) {
      console.error('❌ Real-time update error:', error.message);
    }
  }

  async checkPriceAlerts(commodity, currentPrice) {
    try {
      const result = await pool.query(
        `SELECT pa.*, u.mobile, u.name 
         FROM price_alerts pa
         JOIN users u ON pa.user_id = u.id
         WHERE pa.commodity = $1 
           AND pa.is_active = true
           AND (
             (pa.alert_type = 'above' AND $2 >= pa.target_price) OR
             (pa.alert_type = 'below' AND $2 <= pa.target_price)
           )`,
        [commodity, currentPrice]
      );

      for (const alert of result.rows) {
        // Send socket notification to user
        this.io.to(`user_${alert.user_id}`).emit('alert:price_reached', {
          commodity: alert.commodity,
          target_price: alert.target_price,
          current_price: currentPrice,
          alert_type: alert.alert_type,
          message_hi: `${commodity} का भाव ₹${currentPrice} हो गया! आपका टारगेट ₹${alert.target_price} था।`,
          message_en: `${commodity} price reached ₹${currentPrice}! Your target was ₹${alert.target_price}.`,
          timestamp: new Date().toISOString()
        });

        // Mark alert as triggered
        await pool.query(
          'UPDATE price_alerts SET is_active = false, triggered_at = NOW() WHERE id = $1',
          [alert.id]
        );

        // Save notification to DB
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, type, data, created_at)
           VALUES ($1, $2, $3, $4, $5, NOW())`,
          [
            alert.user_id,
            'मंडी भाव अलर्ट',
            `${commodity} का भाव ₹${currentPrice} हो गया!`,
            'price_alert',
            JSON.stringify({ commodity, current_price: currentPrice, target_price: alert.target_price })
          ]
        ).catch(() => {}); // Ignore if notifications table doesn't exist
      }
    } catch (error) {
      console.error('Price alert check error:', error.message);
    }
  }

  /**
   * Subscribe user to specific crops/state
   */
  subscribeUser(userId, crops, state) {
    this.subscribers.set(userId, { crops, state, subscribedAt: new Date() });
    console.log(`👤 User ${userId} subscribed to ${crops.join(', ')} in ${state}`);
  }

  unsubscribeUser(userId) {
    this.subscribers.delete(userId);
    console.log(`👤 User ${userId} unsubscribed`);
  }

  /**
   * Get current cached prices
   */
  getCachedPrices(state = null) {
    const prices = [];
    for (const [key, value] of this.priceCache.entries()) {
      if (!state || value.state === state) {
        prices.push(value);
      }
    }
    return prices;
  }

  /**
   * Force refresh for specific crop/state
   */
  async forceRefresh(crop, state) {
    const prices = await MandiService.getMandiPrices(crop, state);
    if (prices.length > 0) {
      const best = prices[0];
      const priceData = {
        crop,
        state,
        price: parseFloat(best.modal_price) || 0,
        market: best.market_name,
        date: best.price_date,
        timestamp: new Date().toISOString()
      };
      this.priceCache.set(`${crop}_${state}`, priceData);
      
      // Broadcast immediate update
      this.io.emit('mandi:price_update', {
        crop,
        state,
        new_price: priceData.price,
        market: priceData.market,
        timestamp: priceData.timestamp,
        forced: true
      });
      
      return priceData;
    }
    return null;
  }

  /**
   * Get statistics
   */
  getStats() {
    return {
      cached_prices: this.priceCache.size,
      active_subscribers: this.subscribers.size,
      update_interval: '5 minutes',
      last_update: this.priceCache.size > 0 
        ? Array.from(this.priceCache.values())[0].timestamp 
        : null
    };
  }
}

module.exports = MandiRealtimeService;
