const WeatherService = require('../services/weatherService');
const pool = require('../config/database');

// Get current weather
exports.getCurrentWeather = async (req, res) => {
  try {
    const { location, lat, lon } = req.query;
    const userId = req.user?.id;

    // Priority: lat/lon > location > user profile location
    if (lat && lon) {
      // Use coordinates
      const weather = await WeatherService.getCurrentWeatherByCoords(parseFloat(lat), parseFloat(lon));
      const farmingAdvice = WeatherService.getFarmingAdvice(weather);
      const forecast = await WeatherService.getForecastByCoords(parseFloat(lat), parseFloat(lon));
      const farmerAlerts = WeatherService.getFarmerAlerts(weather, forecast);

      return res.json({
        success: true,
        weather,
        advice: farmingAdvice.advice,
        warnings: farmingAdvice.warnings,
        farmerAlerts
      });
    }

    // Get user location if not provided
    let userLocation = location;
    if (!userLocation && userId) {
      const userQuery = await pool.query(
        'SELECT location, district, state FROM users WHERE id = $1',
        [userId]
      );
      if (userQuery.rows[0]) {
        userLocation = userQuery.rows[0].district || userQuery.rows[0].location;
      }
    }

    const weather = await WeatherService.getCurrentWeather(userLocation || 'Delhi');
    const farmingAdvice = WeatherService.getFarmingAdvice(weather);
    const forecast = await WeatherService.getForecast(userLocation || 'Delhi');
    const farmerAlerts = WeatherService.getFarmerAlerts(weather, forecast);

    res.json({
      success: true,
      weather,
      advice: farmingAdvice.advice,
      warnings: farmingAdvice.warnings,
      farmerAlerts
    });
  } catch (error) {
    console.error('Weather Controller Error:', error);
    res.status(500).json({ success: false, message: 'Weather fetch failed' });
  }
};

// Get hourly forecast
exports.getHourlyForecast = async (req, res) => {
  try {
    const { lat, lon } = req.query;

    if (!lat || !lon) {
      return res.status(400).json({ 
        success: false, 
        message: 'Latitude and longitude required' 
      });
    }

    const hourly = await WeatherService.getHourlyForecast(parseFloat(lat), parseFloat(lon));

    res.json({
      success: true,
      hourly
    });
  } catch (error) {
    console.error('Hourly Forecast Error:', error);
    res.status(500).json({ success: false, message: 'Hourly forecast fetch failed' });
  }
};

// Get 5-day forecast
exports.getForecast = async (req, res) => {
  try {
    const { location } = req.query;
    const userId = req.user?.id;

    let userLocation = location;
    if (!userLocation && userId) {
      const userQuery = await pool.query(
        'SELECT location, district FROM users WHERE id = $1',
        [userId]
      );
      if (userQuery.rows[0]) {
        userLocation = userQuery.rows[0].district || userQuery.rows[0].location;
      }
    }

    const forecast = await WeatherService.getForecast(userLocation || 'Delhi');

    res.json({
      success: true,
      forecast
    });
  } catch (error) {
    console.error('Forecast Controller Error:', error);
    res.status(500).json({ success: false, message: 'Forecast fetch failed' });
  }
};

// Get weather alerts
exports.getAlerts = async (req, res) => {
  try {
    const { lat, lon } = req.query;

    if (!lat || !lon) {
      return res.status(400).json({ 
        success: false, 
        message: 'Latitude and longitude required' 
      });
    }

    const alerts = await WeatherService.getWeatherAlerts(parseFloat(lat), parseFloat(lon));

    res.json({
      success: true,
      alerts,
      count: alerts.length
    });
  } catch (error) {
    console.error('Alerts Controller Error:', error);
    res.status(500).json({ success: false, message: 'Alerts fetch failed' });
  }
};
