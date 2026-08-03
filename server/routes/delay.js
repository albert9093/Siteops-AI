// /api/delay — Subcontractor Delay & Dependency Mapper, now monsoon-aware.
// Input: a daily-log free-text block (or array of structured log entries),
// plus an optional `region` (Sri Lankan district/city).
// Output: a JSON plan describing the dependency graph, critical path,
// recommended reshuffle actions, AND a weather_impact section that accounts
// for the region's current monsoon season + live rain forecast.

import express from 'express';
import { chatCompletion, safeJsonParse } from '../services/groqModels.js';
import { getMonsoonStatus, WEATHER_SENSITIVITY_GUIDE } from '../data/monsoonCalendar.js';
import { fetchRainForecast, summarizeForecast } from '../services/weather.js';
import { getDocuments } from './documents.js';

const router = express.Router();

function enforceWeatherAwarePlan(parsed, weatherContext, logsText) {
  if (!parsed || typeof parsed !== 'object') return parsed;

  const recommendations = Array.isArray(parsed.recommendations) ? [...parsed.recommendations] : [];
  const weatherImpact = parsed.weather_impact || {};
  const scheduleAdjustments = Array.isArray(weatherImpact.schedule_adjustments)
    ? [...weatherImpact.schedule_adjustments]
    : [];

  const logLower = logsText.toLowerCase();
  const weatherRisk = Boolean(weatherContext?.forecastAvailable || weatherContext?.season?.toLowerCase().includes('monsoon'));
  const wetDays = Number(weatherContext?.wetDayCount ?? 0);

  const hasExteriorTrade = /(excavation|foundation|footing|concrete|roofing|scaffolding|road|masonry|rendering|painting)/.test(logLower);
  const hasInteriorTrade = /(drywall|partition|painting|flooring|electrical|plumbing)/.test(logLower);

  const addRecommendation = (action, trade, expected_saved_days, rationale) => {
    const alreadyExists = recommendations.some(
      (item) => item.action === action || (item.trade === trade && item.rationale === rationale)
    );
    if (!alreadyExists) {
      recommendations.push({ action, trade, expected_saved_days, rationale });
    }
  };

  const addAdjustment = (action, trade, rationale) => {
    const alreadyExists = scheduleAdjustments.some(
      (item) => item.action === action || (item.trade === trade && item.rationale === rationale)
    );
    if (!alreadyExists) {
      scheduleAdjustments.push({ action, trade, rationale });
    }
  };

  if (weatherRisk && wetDays > 0) {
    const riskSummary = `${weatherContext.season || 'Monsoon'} and ${wetDays} wet day(s) in the rain forecast`;

    if (hasExteriorTrade) {
      addRecommendation(
        'Shift excavation, footing, concrete pours, roofing, and exterior finishing work to the next dry window while the site remains protected from rain.',
        'excavation',
        3,
        `Use the ${riskSummary} to avoid rain-related downtime and protect finishing quality.`
      );
      addAdjustment(
        'Schedule excavation and exterior concrete pours in the next forecasted dry window and delay them if rain remains above 60% chance.',
        'excavation',
        `The selected region is in ${weatherContext.season || 'a wet monsoon window'} with ${wetDays} wet day(s), so exterior work must be moved into dry windows.`
      );
    }

    if (hasInteriorTrade) {
      addRecommendation(
        'Move drywall, interior electrical rough-in, and internal finishing work into the wet-weather window to keep crews productive while exterior works are paused.',
        'drywall',
        2,
        `Use the ${riskSummary} to keep crews productive on interior work while rain blocks weather-sensitive external tasks.`
      );
      addAdjustment(
        'Deploy interior trades like drywall, MEP rough-in, and flooring under cover during the rainiest days while exterior crews wait for dry conditions.',
        'drywall',
        `The forecast shows ${wetDays} wet day(s), so interior and weather-independent trade work should absorb the schedule while exterior work is postponed.`
      );
    }
  }

  const riskLevel = weatherImpact.risk_level || weatherContext?.baselineRiskLevel || 'low';
  weatherImpact.risk_level = riskLevel;
  weatherImpact.schedule_adjustments = scheduleAdjustments;
  if (!Array.isArray(weatherImpact.weather_sensitive_trades) || weatherImpact.weather_sensitive_trades.length === 0) {
    weatherImpact.weather_sensitive_trades = [
      { trade: 'excavation', sensitivity: 'high', note: 'Rain and monsoon conditions directly reduce productivity and increase site safety risk.' },
      { trade: 'drywall', sensitivity: 'low', note: 'Interior work can continue under cover while the weather is wet.' },
    ].filter((item) => logLower.includes(item.trade));
  }
  parsed.recommendations = recommendations;
  parsed.weather_impact = weatherImpact;

  if (weatherRisk && recommendations.length > 0 && !parsed.summary?.toLowerCase().includes('monsoon')) {
    parsed.summary = `${parsed.summary || 'Project status is stable'} Monsoon and rain forecast risk remain material, so the plan should front-load dry-window exterior work and shift weather-independent trade work into wet periods.`;
  }

  return parsed;
}

const SYSTEM_PROMPT = `You are a construction project scheduler AI for sites in Sri Lanka. You read
daily site logs and identify the dependency graph between subcontractor trades, the critical path,
and produce concrete schedule-reshuffle recommendations that preserve the contractual completion
deadline — while accounting for the region's current monsoon season and rain forecast.

You MUST return a single JSON object with this exact shape (no commentary, no markdown):

{
  "trades": [
    { "name": "string", "status": "on-track | delayed | blocked | done", "delay_days": number }
  ],
  "dependencies": [
    { "from": "trade name", "to": "trade name", "reason": "string" }
  ],
  "critical_path": ["trade name", "trade name"],
  "risks": [
    { "trade": "string", "level": "low | medium | high", "description": "string" }
  ],
  "recommendations": [
    { "action": "string", "trade": "string", "expected_saved_days": number, "rationale": "string" }
  ],
  "weather_impact": {
    "risk_level": "low | medium | high",
    "summary": "1-2 sentence weather-risk summary for the project manager",
    "weather_sensitive_trades": [
      { "trade": "string (must be a trade name from the logs)", "sensitivity": "low | medium | high", "note": "string" }
    ],
    "schedule_adjustments": [
      { "action": "string, concrete", "trade": "string", "rationale": "string, must reference the monsoon/forecast context given" }
    ]
  },
  "summary": "string"
}

Rules:
- Use ONLY the trade names that appear in the input logs.
- If a trade is not mentioned at all, do not invent it.
- "critical_path" should list the longest chain of dependent work.
- "recommendations" must be CONCRETE actions (e.g. "rotate drywall crew to Level 2 east wing
  while electrical finishes Level 1 west wing"). No vague advice.
- "weather_impact" must use the monsoon status and forecast data given to you below — do not
  invent weather data. If no live forecast was available, base "weather_impact" on the monsoon
  season alone and say so in the summary.
- Weather-sensitive exterior trades (excavation, concrete pours, roofing, exterior painting,
  scaffolding, road works) should be flagged higher sensitivity than interior trades.
- Prefer schedule adjustments that front-load weather-sensitive work into dry windows and shift
  interior/weather-independent trades into forecasted wet days.
- If the selected region is in a monsoon season or the 7-day forecast contains multiple wet days,
  you MUST include at least two concrete schedule adjustments in "weather_impact.schedule_adjustments"
  and at least one recommendation that explicitly references the rain forecast or monsoon conditions.
- "summary" is a 2-sentence status for the project manager, and should mention monsoon risk if it
  materially affects the plan.`;

router.post('/', async (req, res, next) => {
  try {
    const { logs, region, documentIds = [] } = req.body || {};
    if (!logs || (typeof logs !== 'string' && !Array.isArray(logs))) {
      return res.status(400).json({ error: 'Provide "logs" as a string or array of log entries.' });
    }

    const logsText = Array.isArray(logs)
      ? logs.map((l, i) => `Log ${i + 1} (${l.date || 'no-date'}):\n${l.text || JSON.stringify(l)}`).join('\n\n')
      : logs;

    const uploadedDocs = Array.isArray(documentIds) ? getDocuments(documentIds) : [];
    const uploadedContext = uploadedDocs.length
      ? uploadedDocs
          .map((doc, i) => `--- Uploaded attachment ${i + 1}: ${doc.filename} ---\n${doc.text}`)
          .join('\n\n')
      : '';

    const finalLogsText = [logsText, uploadedContext].filter(Boolean).join('\n\n');

    // 1) Resolve monsoon season/zone for the region (defaults to Colombo).
    const monsoon = getMonsoonStatus(region);

    // 2) Prefer live weather data from WeatherAPI.com for the selected region, with Open-Meteo fallback.
    const forecast = await fetchRainForecast(monsoon.lat, monsoon.lon, monsoon.region);
    const forecastSummary = summarizeForecast(forecast);

    const weatherBrief = [
      `Region: ${monsoon.region}${monsoon.assumedRegion ? ' (not recognized — defaulted to Colombo, note this assumption)' : ''} (${monsoon.zone})`,
      `Current monsoon status: ${monsoon.season} — baseline risk: ${monsoon.riskLevel}`,
      forecastSummary
        ? `Live ${forecastSummary.source} forecast for ${forecast.location || monsoon.region} (${forecastSummary.wetDayCount} day(s) with significant rain):\n${forecastSummary.text}${forecastSummary.current ? `\nCurrent conditions: ${forecastSummary.current.condition}, ${forecastSummary.current.tempC}°C, ${forecastSummary.current.precipitationMm}mm rain, ${forecastSummary.current.windKph} kph wind.` : ''}`
        : 'Live forecast unavailable — base weather_impact on the monsoon season only.',
      `Weather-sensitivity guide:\n${WEATHER_SENSITIVITY_GUIDE.map(
        (g) => `- ${g.sensitivity}: ${g.examples.join(', ')} — ${g.note}`
      ).join('\n')}`,
    ].join('\n\n');

    const userPrompt = `Analyze the following construction site daily logs and produce the
dependency graph + monsoon-aware schedule recommendations as JSON.

=== SITE LOGS ===
${finalLogsText}
=== END LOGS ===

=== WEATHER / MONSOON CONTEXT ===
${weatherBrief}
=== END WEATHER CONTEXT ===

Remember: respond with ONLY the JSON object, no prose, no fences.`;

    const { content } = await chatCompletion({
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.2,
      max_tokens: 1700,
    });

    const model = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
    const weatherContext = {
      region: monsoon.region,
      assumedRegion: monsoon.assumedRegion,
      zone: monsoon.zone,
      season: monsoon.season,
      baselineRiskLevel: monsoon.riskLevel,
      forecastAvailable: Boolean(forecastSummary),
      wetDayCount: forecastSummary?.wetDayCount ?? null,
      wetDates: forecastSummary?.wetDates ?? [],
      source: forecastSummary?.source || (forecast?.source || 'unknown'),
      current: forecastSummary?.current || forecast?.current || null,
      forecast: forecast?.forecast || forecast || [],
    };

    let parsed = safeJsonParse(content);
    if (!parsed) {
      // Fallback: return raw text in a structured envelope so the UI can still display something.
      return res.json({
        parsed: false,
        raw: content,
        weatherContext,
        model,
      });
    }

    const enforced = enforceWeatherAwarePlan(parsed, weatherContext, finalLogsText);
    res.json({ parsed: true, analysis: enforced, weatherContext, model });
  } catch (err) {
    next(err);
  }
});

export default router;
