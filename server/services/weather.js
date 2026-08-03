// Weather data layer for the delay mapper.
// We prefer WeatherAPI.com for real-time region-specific forecast data because it gives
// current conditions + a 7-day forecast with actual rain probability and precipitation
// totals. Open-Meteo remains as a fallback when no WeatherAPI key is set.

const WEATHER_API_URL = 'https://api.weatherapi.com/v1/forecast.json';
const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';
const TIMEOUT_MS = 8000;

function buildTimeout() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  return { controller, timer };
}

export async function fetchRainForecast(lat, lon, regionName = '') {
  if (typeof lat !== 'number' || typeof lon !== 'number') return null;

  const key = process.env.WEATHER_API_KEY;
  if (key && key.trim()) {
    const url = new URL(WEATHER_API_URL);
    url.searchParams.set('key', key);
    url.searchParams.set('q', `${lat},${lon}`);
    url.searchParams.set('days', '7');
    url.searchParams.set('aqi', 'no');
    url.searchParams.set('alerts', 'no');

    const { controller, timer } = buildTimeout();

    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const data = await res.json();
      const forecastDays = data?.forecast?.forecastday || [];
      if (!forecastDays.length) return null;

      const days = forecastDays.map((day) => ({
        date: day.date,
        precipitationMm: Number(day.day?.totalprecip_mm ?? 0),
        precipitationProbability: Number(day.day?.daily_chance_of_rain ?? 0),
        condition: day.day?.condition?.text || 'Weather forecast',
        maxtempC: Number(day.day?.maxtemp_c ?? 0),
        mintempC: Number(day.day?.mintemp_c ?? 0),
      }));

      return {
        source: 'weatherapi.com',
        location: regionName || data?.location?.name || 'Selected site region',
        current: {
          tempC: Number(data?.current?.temp_c ?? 0),
          condition: data?.current?.condition?.text || 'Current weather',
          precipitationMm: Number(data?.current?.precip_mm ?? 0),
          humidity: Number(data?.current?.humidity ?? 0),
          windKph: Number(data?.current?.wind_kph ?? 0),
        },
        forecast: days,
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  // Fallback to Open-Meteo (no API key required) if WeatherAPI isn't configured.
  const url = new URL(OPEN_METEO_URL);
  url.searchParams.set('latitude', lat);
  url.searchParams.set('longitude', lon);
  url.searchParams.set('daily', 'precipitation_sum,precipitation_probability_max');
  url.searchParams.set('timezone', 'Asia/Colombo');
  url.searchParams.set('forecast_days', '7');

  const { controller, timer } = buildTimeout();

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = await res.json();
    const days = data?.daily?.time || [];
    const mm = data?.daily?.precipitation_sum || [];
    const prob = data?.daily?.precipitation_probability_max || [];

    return {
      source: 'open-meteo',
      location: regionName || 'Selected site region',
      current: null,
      forecast: days.map((date, i) => ({
        date,
        precipitationMm: Number(mm[i] ?? 0),
        precipitationProbability: Number(prob[i] ?? 0),
        condition: 'Regional rain forecast',
        maxtempC: null,
        mintempC: null,
      })),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function summarizeForecast(forecast) {
  if (!forecast || !forecast.forecast || forecast.forecast.length === 0) return null;

  const wetDays = forecast.forecast.filter(
    (d) => (d.precipitationProbability ?? 0) >= 50 || (d.precipitationMm ?? 0) >= 5
  );

  const lines = forecast.forecast.map(
    (d) =>
      `${d.date}: ${d.precipitationMm ?? 0}mm, ${d.precipitationProbability ?? 0}% chance of rain${d.condition ? ` (${d.condition})` : ''}`
  );

  return {
    wetDayCount: wetDays.length,
    wetDates: wetDays.map((d) => d.date),
    source: forecast.source || 'weather',
    current: forecast.current || null,
    text: lines.join('\n'),
  };
}
