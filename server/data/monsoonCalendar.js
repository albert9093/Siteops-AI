// Sri Lanka monsoon reference data — used to ground the Delay Mapper's
// schedule recommendations in the country's rainfall patterns instead of
// treating every day as weather-neutral.
//
// Sri Lanka has two monsoons plus two inter-monsoon (thunderstorm) windows:
//  - Southwest Monsoon ("Yala"): ~mid-May to September — heaviest rain in the
//    Wet Zone (southwest quarter: Colombo, Galle, Kalutara, Ratnapura, the
//    western slopes of the central hills).
//  - Northeast Monsoon ("Maha"): ~December to February — heaviest rain in the
//    Dry Zone (north & east: Jaffna, Trincomalee, Batticaloa, Anuradhapura,
//    Polonnaruwa) and the Dry Zone gets comparatively little rain during Yala.
//  - First Inter-monsoon: March–April — island-wide convectional thunderstorms,
//    short but intense; a common cause of flash flooding and site washouts.
//  - Second Inter-monsoon: October–November — same pattern, and historically
//    the highest flood/landslide risk window nationally (Oct–Nov floods are a
//    recurring news story in Sri Lanka).
//
// Month indices below are 0-based (Jan = 0) to match JS Date#getMonth().

export const ZONES = {
  WET: 'Wet Zone',
  DRY: 'Dry Zone',
  INTERMEDIATE: 'Intermediate Zone',
};

// A reasonably representative set of Sri Lankan districts/cities. lat/lon are
// used for live forecast lookups (see services/weather.js); if a region isn't
// in this table we fall back to Colombo and flag the assumption.
export const REGIONS = {
  Colombo: { zone: ZONES.WET, lat: 6.9271, lon: 79.8612 },
  Gampaha: { zone: ZONES.WET, lat: 7.0917, lon: 79.9995 },
  Kalutara: { zone: ZONES.WET, lat: 6.5854, lon: 79.9607 },
  Galle: { zone: ZONES.WET, lat: 6.0535, lon: 80.221 },
  Matara: { zone: ZONES.WET, lat: 5.9485, lon: 80.5353 },
  Ratnapura: { zone: ZONES.WET, lat: 6.6828, lon: 80.4012 },
  Kandy: { zone: ZONES.WET, lat: 7.2906, lon: 80.6337 },
  'Nuwara Eliya': { zone: ZONES.WET, lat: 6.9497, lon: 80.7891 },
  Kurunegala: { zone: ZONES.INTERMEDIATE, lat: 7.4867, lon: 80.3647 },
  Anuradhapura: { zone: ZONES.DRY, lat: 8.3114, lon: 80.4037 },
  Polonnaruwa: { zone: ZONES.DRY, lat: 7.9403, lon: 81.0188 },
  Jaffna: { zone: ZONES.DRY, lat: 9.6615, lon: 80.0255 },
  Trincomalee: { zone: ZONES.DRY, lat: 8.5874, lon: 81.2152 },
  Batticaloa: { zone: ZONES.DRY, lat: 7.7102, lon: 81.6924 },
  Hambantota: { zone: ZONES.DRY, lat: 6.1246, lon: 81.1185 },
  Negombo: { zone: ZONES.WET, lat: 7.2083, lon: 79.8358 },
};

export const DEFAULT_REGION = 'Colombo';

/**
 * Trade-category → weather sensitivity, used as guidance for the model
 * (not a hard classifier — the model still reasons over the actual trade
 * names in the logs, this just anchors it in domain knowledge).
 */
export const WEATHER_SENSITIVITY_GUIDE = [
  {
    sensitivity: 'high',
    examples: [
      'excavation / earthworks',
      'foundation & exterior concrete pours',
      'roofing',
      'road / pavement works',
      'exterior scaffolding erection or removal',
      'crane lifts & tower-crane operation',
      'exterior painting / rendering / plastering',
    ],
    note: 'Rain stops or unsafely delays this work outright; monsoon days should be treated as zero-productivity for these trades.',
  },
  {
    sensitivity: 'medium',
    examples: [
      'exterior masonry / blockwork',
      'site clearing & material laydown',
      'exterior MEP runs (conduit, exterior plumbing)',
      'landscaping / hardscaping',
    ],
    note: 'Slowed, not stopped — expect 30–50% productivity loss on wet days, more on inter-monsoon storm days.',
  },
  {
    sensitivity: 'low',
    examples: [
      'interior electrical / MEP rough-in',
      'drywall / partitioning',
      'interior painting & finishes',
      'flooring',
      'interior plumbing',
      'fabrication / prefab work under cover',
    ],
    note: 'Largely weather-independent once the building envelope is closed in — good candidate to front-load during monsoon windows.',
  },
];

function currentSeason(date, zone) {
  const m = date.getMonth(); // 0=Jan

  const inRange = (start, end) => (start <= end ? m >= start && m <= end : m >= start || m <= end);

  // Inter-monsoon thunderstorm windows apply island-wide.
  if (inRange(2, 3)) {
    return { season: 'First Inter-Monsoon (thunderstorms)', riskLevel: 'medium' };
  }
  if (inRange(9, 10)) {
    return { season: 'Second Inter-Monsoon (thunderstorms, highest flood risk)', riskLevel: 'high' };
  }

  if (zone === ZONES.DRY) {
    // Northeast monsoon (Maha) is the wet season for the dry zone.
    if (inRange(11, 1)) {
      return { season: 'Northeast Monsoon (Maha)', riskLevel: 'high' };
    }
    return { season: 'Dry-zone dry season', riskLevel: 'low' };
  }

  // Wet zone / intermediate zone: Southwest monsoon (Yala) is the wet season.
  if (inRange(4, 8)) {
    return { season: 'Southwest Monsoon (Yala)', riskLevel: 'high' };
  }
  if (inRange(11, 1)) {
    return { season: 'Northeast Monsoon (Maha) — secondary, lighter rain here', riskLevel: 'medium' };
  }
  return { season: 'Relatively dry period', riskLevel: 'low' };
}

/**
 * Returns the current monsoon status for a named region (or Colombo if the
 * region isn't recognized), for use in the delay-mapper prompt.
 */
export function getMonsoonStatus(regionName, date = new Date()) {
  const key = Object.keys(REGIONS).find((r) => r.toLowerCase() === String(regionName || '').toLowerCase());
  const resolvedName = key || DEFAULT_REGION;
  const region = REGIONS[resolvedName];
  const assumed = !key;

  const { season, riskLevel } = currentSeason(date, region.zone);

  return {
    region: resolvedName,
    assumedRegion: assumed,
    zone: region.zone,
    lat: region.lat,
    lon: region.lon,
    season,
    riskLevel,
  };
}
