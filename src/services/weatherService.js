const axios = require('axios');
const cache = require('../utils/cache');

const OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY;
const OPENWEATHER_BASE_URL = 'https://api.openweathermap.org/data/2.5';
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

class WeatherService {
  // Get current weather by coordinates with caching
  static async getCurrentWeatherByCoords(lat, lon) {
    const cacheKey = `weather_coords_${lat}_${lon}`;
    
    // Check cache first
    const cached = cache.get(cacheKey);
    if (cached) {
      console.log('✅ Weather from cache (coords):', lat, lon);
      return cached;
    }

    try {
      if (!OPENWEATHER_API_KEY) {
        const mockData = this.getMockWeather('Your Location');
        cache.set(cacheKey, mockData, CACHE_TTL);
        return mockData;
      }

      const response = await axios.get(`${OPENWEATHER_BASE_URL}/weather`, {
        params: {
          lat,
          lon,
          appid: OPENWEATHER_API_KEY,
          units: 'metric',
          lang: 'hi'
        }
      });

      const data = response.data;
      const formatted = this.formatWeatherData(data);
      
      // Cache the result
      cache.set(cacheKey, formatted, CACHE_TTL);
      
      return formatted;
    } catch (error) {
      console.error('Weather API Error (coords):', error.message);
      const mockData = this.getMockWeather('Your Location');
      cache.set(cacheKey, mockData, CACHE_TTL);
      return mockData;
    }
  }

  // Get forecast by coordinates
  static async getForecastByCoords(lat, lon) {
    const cacheKey = `forecast_coords_${lat}_${lon}`;
    
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      if (!OPENWEATHER_API_KEY) {
        const mockData = this.getMockForecast('Your Location');
        cache.set(cacheKey, mockData, CACHE_TTL);
        return mockData;
      }

      const response = await axios.get(`${OPENWEATHER_BASE_URL}/forecast`, {
        params: {
          lat,
          lon,
          appid: OPENWEATHER_API_KEY,
          units: 'metric',
          lang: 'hi'
        }
      });

      const forecast = this.formatForecastData(response.data);
      cache.set(cacheKey, forecast, CACHE_TTL);
      return forecast;
    } catch (error) {
      console.error('Forecast Error (coords):', error.message);
      const mockData = this.getMockForecast('Your Location');
      cache.set(cacheKey, mockData, CACHE_TTL);
      return mockData;
    }
  }

  // Get current weather with caching
  static async getCurrentWeather(location) {
    const cacheKey = `weather_current_${location}`;
    
    // Check cache first
    const cached = cache.get(cacheKey);
    if (cached) {
      console.log('✅ Weather from cache:', location);
      return cached;
    }

    try {
      if (!OPENWEATHER_API_KEY) {
        const mockData = this.getMockWeather(location);
        cache.set(cacheKey, mockData, CACHE_TTL);
        return mockData;
      }

      const response = await axios.get(`${OPENWEATHER_BASE_URL}/weather`, {
        params: {
          q: location,
          appid: OPENWEATHER_API_KEY,
          units: 'metric',
          lang: 'hi'
        }
      });

      const data = response.data;
      const formatted = this.formatWeatherData(data);
      
      // Cache the result
      cache.set(cacheKey, formatted, CACHE_TTL);
      
      return formatted;
    } catch (error) {
      console.error('Weather API Error:', error.message);
      const mockData = this.getMockWeather(location);
      cache.set(cacheKey, mockData, CACHE_TTL);
      return mockData;
    }
  }

  // Get hourly forecast (48 hours)
  static async getHourlyForecast(lat, lon) {
    const cacheKey = `weather_hourly_${lat}_${lon}`;
    
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      if (!OPENWEATHER_API_KEY) {
        const mockData = this.getMockHourlyForecast();
        cache.set(cacheKey, mockData, CACHE_TTL);
        return mockData;
      }

      const response = await axios.get(`${OPENWEATHER_BASE_URL}/onecall`, {
        params: {
          lat,
          lon,
          appid: OPENWEATHER_API_KEY,
          units: 'metric',
          exclude: 'minutely,daily'
        }
      });

      const hourly = response.data.hourly.slice(0, 24).map(hour => ({
        time: new Date(hour.dt * 1000).toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' }),
        temp: Math.round(hour.temp),
        feels_like: Math.round(hour.feels_like),
        humidity: hour.humidity,
        wind_speed: Math.round(hour.wind_speed * 3.6),
        description: hour.weather[0].description,
        icon: hour.weather[0].icon,
        rain_probability: hour.pop * 100
      }));

      cache.set(cacheKey, hourly, CACHE_TTL);
      return hourly;
    } catch (error) {
      console.error('Hourly Forecast Error:', error.message);
      const mockData = this.getMockHourlyForecast();
      cache.set(cacheKey, mockData, CACHE_TTL);
      return mockData;
    }
  }

  // Get 5-day forecast
  static async getForecast(location) {
    try {
      if (!OPENWEATHER_API_KEY) {
        return this.getMockForecast(location);
      }

      const response = await axios.get(`${OPENWEATHER_BASE_URL}/forecast`, {
        params: {
          q: location,
          appid: OPENWEATHER_API_KEY,
          units: 'metric',
          lang: 'hi'
        }
      });

      return this.formatForecastData(response.data);
    } catch (error) {
      console.error('Forecast API Error:', error.message);
      return this.getMockForecast(location);
    }
  }

  // Get weather alerts with intelligent detection
  static async getWeatherAlerts(lat, lon) {
    const cacheKey = `weather_alerts_${lat}_${lon}`;
    
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      const alerts = [];
      
      // Get current weather and forecast
      const weather = await this.getCurrentWeatherByCoords(lat, lon);
      const forecast = await this.getForecastByCoords(lat, lon);

      // Lightning/Storm Detection
      if (weather.main === 'Thunderstorm' || weather.description.includes('thunder')) {
        alerts.push({
          id: `lightning_${Date.now()}`,
          type: 'lightning',
          severity: 'extreme',
          validUntil: new Date(Date.now() + 2 * 60 * 60 * 1000) // 2 hours
        });
      }

      // Frost Warning (Cold + High Humidity at night)
      const hour = new Date().getHours();
      if (weather.temp < 5 && weather.humidity > 70 && (hour >= 22 || hour <= 6)) {
        alerts.push({
          id: `frost_${Date.now()}`,
          type: 'frost',
          severity: 'high',
          validUntil: new Date(Date.now() + 12 * 60 * 60 * 1000) // 12 hours
        });
      }

      // Heatwave Warning
      if (weather.temp > 40 || weather.feels_like > 45) {
        alerts.push({
          id: `heatwave_${Date.now()}`,
          type: 'heatwave',
          severity: 'extreme',
          validUntil: new Date(Date.now() + 6 * 60 * 60 * 1000) // 6 hours
        });
      }

      // Heavy Rain Warning
      if (weather.main === 'Rain' && weather.description.includes('heavy')) {
        alerts.push({
          id: `heavyrain_${Date.now()}`,
          type: 'heavyrain',
          severity: 'high',
          validUntil: new Date(Date.now() + 4 * 60 * 60 * 1000) // 4 hours
        });
      }

      // Strong Wind Warning
      if (weather.wind_speed > 40) {
        alerts.push({
          id: `wind_${Date.now()}`,
          type: 'wind',
          severity: 'high',
          validUntil: new Date(Date.now() + 3 * 60 * 60 * 1000) // 3 hours
        });
      }

      // Storm Warning (Multiple conditions)
      if (weather.wind_speed > 50 && weather.main === 'Rain') {
        alerts.push({
          id: `storm_${Date.now()}`,
          type: 'storm',
          severity: 'extreme',
          validUntil: new Date(Date.now() + 4 * 60 * 60 * 1000) // 4 hours
        });
      }

      // Forecast-based alerts
      if (forecast && forecast.length > 0) {
        const nextDay = forecast[0];
        
        // Next day heavy rain
        if (nextDay.rain > 20) {
          alerts.push({
            id: `heavyrain_forecast_${Date.now()}`,
            type: 'heavyrain',
            severity: 'medium',
            validUntil: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
          });
        }

        // Next day extreme heat
        if (nextDay.temp_max > 42) {
          alerts.push({
            id: `heatwave_forecast_${Date.now()}`,
            type: 'heatwave',
            severity: 'high',
            validUntil: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
          });
        }
      }

      // Cache alerts for 15 minutes
      cache.set(cacheKey, alerts, 15 * 60 * 1000);
      
      return alerts;
    } catch (error) {
      console.error('Weather Alerts Error:', error.message);
      // Return mock alerts for testing
      return this.getMockAlerts();
    }
  }

  // Format weather data
  static formatWeatherData(data) {
    return {
      location: data.name,
      temp: Math.round(data.main.temp),
      feels_like: Math.round(data.main.feels_like),
      temp_min: Math.round(data.main.temp_min),
      temp_max: Math.round(data.main.temp_max),
      humidity: data.main.humidity,
      pressure: data.main.pressure,
      wind_speed: Math.round(data.wind.speed * 3.6), // m/s to km/h
      wind_direction: data.wind.deg,
      description: data.weather[0].description,
      icon: data.weather[0].icon,
      main: data.weather[0].main,
      clouds: data.clouds.all,
      visibility: data.visibility / 1000, // meters to km
      sunrise: new Date(data.sys.sunrise * 1000).toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' }),
      sunset: new Date(data.sys.sunset * 1000).toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' }),
      timestamp: new Date(data.dt * 1000)
    };
  }

  // Format forecast data
  static formatForecastData(data) {
    const dailyForecasts = {};
    
    data.list.forEach(item => {
      const date = new Date(item.dt * 1000).toLocaleDateString('hi-IN');
      if (!dailyForecasts[date]) {
        dailyForecasts[date] = {
          date,
          temp_min: item.main.temp_min,
          temp_max: item.main.temp_max,
          description: item.weather[0].description,
          icon: item.weather[0].icon,
          humidity: item.main.humidity,
          rain: item.rain?.['3h'] || 0,
          wind_speed: Math.round(item.wind.speed * 3.6)
        };
      } else {
        dailyForecasts[date].temp_min = Math.min(dailyForecasts[date].temp_min, item.main.temp_min);
        dailyForecasts[date].temp_max = Math.max(dailyForecasts[date].temp_max, item.main.temp_max);
        dailyForecasts[date].rain += item.rain?.['3h'] || 0;
      }
    });

    return Object.values(dailyForecasts).slice(0, 5);
  }

  // Get farming advice based on weather
  static getFarmingAdvice(weather) {
    const advice = [];
    const warnings = [];

    // Temperature-based advice
    if (weather.temp > 40) {
      warnings.push({
        type: 'heat',
        severity: 'high',
        message: '🔥 Bahut garmi hai - dopahar 12-4 baje kaam na karein',
        action: 'Subah jaldi ya shaam ko kaam karein'
      });
      advice.push('Fasal ko zyada paani dein');
      advice.push('Mulching karein (mitti ko dhakein)');
    } else if (weather.temp > 35) {
      advice.push('Garmi zyada hai - sinchai regular karein');
    } else if (weather.temp < 10) {
      warnings.push({
        type: 'cold',
        severity: 'medium',
        message: '❄️ Sardi zyada hai - fasal ko bachayein',
        action: 'Raat ko fasal dhak dein'
      });
      advice.push('Thandi se sensitive fasal ko cover karein');
    }

    // Humidity-based advice
    if (weather.humidity > 80) {
      warnings.push({
        type: 'humidity',
        severity: 'medium',
        message: '💧 Nami bahut zyada hai - fungal rog ka khatra',
        action: 'Fungicide spray karein'
      });
      advice.push('Drainage ka dhyan rakhein');
      advice.push('Fungicide spray karein (preventive)');
    }

    // Wind-based advice
    if (weather.wind_speed > 40) {
      warnings.push({
        type: 'wind',
        severity: 'high',
        message: '💨 Tez hawa chal rahi hai',
        action: 'Spray na karein, fasal gir sakti hai'
      });
    }

    // Rain prediction (based on clouds and humidity)
    if (weather.clouds > 70 && weather.humidity > 70) {
      warnings.push({
        type: 'rain',
        severity: 'medium',
        message: '🌧️ Barish ki sambhavna hai',
        action: 'Drainage check karein, katai ready fasal kaatein'
      });
      advice.push('Fungicide spray karein (barish se pehle)');
      advice.push('Drainage system check karein');
    }

    // General advice
    if (weather.temp >= 25 && weather.temp <= 35 && weather.humidity < 70) {
      advice.push('✅ Mausam achha hai - khaad/dawa ka chidkao kar sakte hain');
    }

    return { advice, warnings };
  }

  // Mock weather data (for development)
  static getMockWeather(location) {
    return {
      location: location || 'Rampur, UP',
      temp: 32,
      feels_like: 35,
      temp_min: 28,
      temp_max: 36,
      humidity: 65,
      pressure: 1012,
      wind_speed: 12,
      wind_direction: 180,
      description: 'Dhoop aur baadal',
      icon: '02d',
      main: 'Clouds',
      clouds: 40,
      visibility: 10,
      sunrise: '05:45',
      sunset: '18:30',
      timestamp: new Date()
    };
  }

  static getMockForecast(location) {
    const today = new Date();
    return Array.from({ length: 5 }, (_, i) => {
      const date = new Date(today);
      date.setDate(date.getDate() + i);
      return {
        date: date.toLocaleDateString('hi-IN'),
        temp_min: 25 + Math.random() * 5,
        temp_max: 32 + Math.random() * 8,
        description: i === 2 ? 'Barish' : 'Dhoop',
        icon: i === 2 ? '10d' : '01d',
        humidity: 60 + Math.random() * 20,
        rain: i === 2 ? 15 : 0,
        wind_speed: 10 + Math.random() * 10
      };
    });
  }

  static getMockAlerts() {
    // Return realistic alerts for testing
    const now = Date.now();
    return [
      {
        id: `heatwave_${now}`,
        type: 'heatwave',
        severity: 'extreme',
        validUntil: new Date(now + 6 * 60 * 60 * 1000)
      },
      {
        id: `wind_${now}`,
        type: 'wind',
        severity: 'high',
        validUntil: new Date(now + 3 * 60 * 60 * 1000)
      }
    ];
  }

  // Mock hourly forecast
  static getMockHourlyForecast() {
    const hours = [];
    const now = new Date();
    
    for (let i = 0; i < 24; i++) {
      const time = new Date(now.getTime() + i * 60 * 60 * 1000);
      hours.push({
        time: time.toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' }),
        temp: 28 + Math.round(Math.random() * 8),
        feels_like: 30 + Math.round(Math.random() * 8),
        humidity: 60 + Math.round(Math.random() * 20),
        wind_speed: 10 + Math.round(Math.random() * 10),
        description: i % 3 === 0 ? 'Barish' : 'Dhoop',
        icon: i % 3 === 0 ? '10d' : '01d',
        rain_probability: i % 3 === 0 ? 70 : 20
      });
    }
    
    return hours;
  }

  // Get farmer-specific alerts
  static getFarmerAlerts(weather, forecast = []) {
    const alerts = [];

    // Heat alert
    if (weather.temp > 38) {
      alerts.push({
        type: 'heat',
        severity: 'high',
        title: '🔥 Garmi Alert',
        message: 'Bahut garmi hai - dopahar 12-4 baje kaam na karein',
        actions: [
          'Subah jaldi (5-9 AM) kaam karein',
          'Shaam ko (4-7 PM) kaam karein',
          'Zyada paani piyein',
          'Fasal ko zyada paani dein'
        ]
      });
    }

    // Humidity alert
    if (weather.humidity > 80) {
      alerts.push({
        type: 'humidity',
        severity: 'medium',
        title: '💧 Nami Alert',
        message: 'Nami bahut zyada hai - fungal rog ka khatra',
        actions: [
          'Fungicide spray karein (preventive)',
          'Drainage ka dhyan rakhein',
          'Fasal ka regular inspection karein',
          'Prabhavit pattiyon ko hatayein'
        ]
      });
    }

    // Wind alert
    if (weather.wind_speed > 40) {
      alerts.push({
        type: 'wind',
        severity: 'high',
        title: '💨 Tez Hawa Alert',
        message: 'Bahut tez hawa chal rahi hai',
        actions: [
          'Spray na karein (dawa udh jayegi)',
          'Fasal gir sakti hai - support dein',
          'Plastic cover hata dein',
          'Hawa ruk jane ka wait karein'
        ]
      });
    }

    // Rain alert (from forecast)
    const rainForecast = forecast.find(f => f.rain > 10);
    if (rainForecast) {
      alerts.push({
        type: 'rain',
        severity: 'medium',
        title: '🌧️ Barish Alert',
        message: 'Agle 24 ghante mein barish ki sambhavna',
        actions: [
          'Drainage system check karein',
          'Katai ready fasal jaldi kaatein',
          'Fungicide spray karein (barish se pehle)',
          'Paani ka jama na hone dein'
        ]
      });
    }

    // Cold alert
    if (weather.temp < 10) {
      alerts.push({
        type: 'cold',
        severity: 'medium',
        title: '❄️ Sardi Alert',
        message: 'Bahut sardi hai - fasal ko bachayein',
        actions: [
          'Raat ko fasal dhak dein',
          'Thandi-sensitive fasal ko cover karein',
          'Sinchai subah mein karein',
          'Pala se bachayein'
        ]
      });
    }

    // Good weather
    if (weather.temp >= 25 && weather.temp <= 35 && weather.humidity < 70 && weather.wind_speed < 30) {
      alerts.push({
        type: 'good',
        severity: 'low',
        title: '✅ Achha Mausam',
        message: 'Mausam kheti ke liye achha hai',
        actions: [
          'Khaad/dawa ka chidkao kar sakte hain',
          'Beej bo sakte hain',
          'Sinchai kar sakte hain',
          'Katai kar sakte hain'
        ]
      });
    }

    return alerts;
  }
}

module.exports = WeatherService;
