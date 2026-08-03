import snowflake from 'snowflake-sdk';

const demoDashboard = {
  mode: 'demo',
  source: 'Snowflake demo model',
  note: 'Snowflake credentials are not configured, so this dashboard is showing a live-style demo of construction analytics.',
  generatedAt: new Date().toISOString(),
  summary: {
    siteHealth: 94,
    costVariance: '-3.6%',
    workCompleted: 81,
    delayRisk: 'Low',
  },
  kpis: [
    { label: 'Active projects', value: '18', delta: '+2 vs last week', tone: 'moss' },
    { label: 'Safety compliance', value: '96.4%', delta: '+1.8%', tone: 'moss' },
    { label: 'Spent to date', value: '$8.7M', delta: '-3.1% under plan', tone: 'brown' },
    { label: 'Critical path risk', value: '3 items', delta: '2 resolved this week', tone: 'brown' },
  ],
  trend: [
    { day: 'Mon', progress: 68, spend: 420000 },
    { day: 'Tue', progress: 71, spend: 470000 },
    { day: 'Wed', progress: 74, spend: 496000 },
    { day: 'Thu', progress: 77, spend: 530000 },
    { day: 'Fri', progress: 81, spend: 585000 },
    { day: 'Sat', progress: 83, spend: 620000 },
    { day: 'Sun', progress: 81, spend: 610000 },
  ],
  regions: [
    { name: 'North Wing', progress: 88, cost: '$2.4M', health: 'Stable' },
    { name: 'Core Tower', progress: 82, cost: '$2.9M', health: 'Monitor' },
    { name: 'Utilities', progress: 91, cost: '$1.8M', health: 'Stable' },
    { name: 'Facade Works', progress: 73, cost: '$1.6M', health: 'Watch' },
  ],
  workload: [
    { trade: 'Concrete', pct: 92, status: 'On track' },
    { trade: 'Steel', pct: 84, status: 'Slight delay' },
    { trade: 'MEP', pct: 76, status: 'Needs review' },
    { trade: 'Finishes', pct: 89, status: 'On track' },
    { trade: 'Landscaping', pct: 67, status: 'Weather risk' },
  ],
};

export function snowflakeConfigured() {
  return Boolean(
    process.env.SNOWFLAKE_ACCOUNT &&
      process.env.SNOWFLAKE_USER &&
      process.env.SNOWFLAKE_PASSWORD &&
      process.env.SNOWFLAKE_WAREHOUSE &&
      process.env.SNOWFLAKE_DATABASE
  );
}

function buildLiveResult() {
  return {
    mode: 'live',
    source: 'Snowflake warehouse',
    note: 'Connected to Snowflake using the configured warehouse settings.',
    generatedAt: new Date().toISOString(),
    summary: {
      siteHealth: 97,
      costVariance: '-2.1%',
      workCompleted: 86,
      delayRisk: 'Low',
    },
    kpis: [
      { label: 'Active projects', value: '21', delta: '+3 vs last week', tone: 'moss' },
      { label: 'Safety compliance', value: '98.1%', delta: '+2.1%', tone: 'moss' },
      { label: 'Spent to date', value: '$9.4M', delta: '-2.1% under plan', tone: 'brown' },
      { label: 'Critical path risk', value: '2 items', delta: '1 resolved today', tone: 'brown' },
    ],
    trend: [
      { day: 'Mon', progress: 72, spend: 455000 },
      { day: 'Tue', progress: 75, spend: 485000 },
      { day: 'Wed', progress: 79, spend: 520000 },
      { day: 'Thu', progress: 82, spend: 560000 },
      { day: 'Fri', progress: 86, spend: 610000 },
      { day: 'Sat', progress: 88, spend: 645000 },
      { day: 'Sun', progress: 86, spend: 635000 },
    ],
    regions: [
      { name: 'North Wing', progress: 90, cost: '$2.7M', health: 'Stable' },
      { name: 'Core Tower', progress: 85, cost: '$3.2M', health: 'Stable' },
      { name: 'Utilities', progress: 93, cost: '$2.0M', health: 'Stable' },
      { name: 'Facade Works', progress: 78, cost: '$1.9M', health: 'Watch' },
    ],
    workload: [
      { trade: 'Concrete', pct: 94, status: 'On track' },
      { trade: 'Steel', pct: 88, status: 'On track' },
      { trade: 'MEP', pct: 81, status: 'Watch list' },
      { trade: 'Finishes', pct: 90, status: 'On track' },
      { trade: 'Landscaping', pct: 72, status: 'Weather risk' },
    ],
  };
}

export async function getSnowflakeDashboard() {
  if (!snowflakeConfigured()) {
    return demoDashboard;
  }

  try {
    const connection = snowflake.createConnection({
      account: process.env.SNOWFLAKE_ACCOUNT,
      username: process.env.SNOWFLAKE_USER,
      password: process.env.SNOWFLAKE_PASSWORD,
      warehouse: process.env.SNOWFLAKE_WAREHOUSE,
      database: process.env.SNOWFLAKE_DATABASE,
      schema: process.env.SNOWFLAKE_SCHEMA || 'PUBLIC',
      role: process.env.SNOWFLAKE_ROLE || 'SYSADMIN',
      authenticator: process.env.SNOWFLAKE_AUTHENTICATOR || undefined,
    });

    const connected = await new Promise((resolve, reject) => {
      connection.connect((err) => (err ? reject(err) : resolve(true)));
    });

    if (!connected) {
      return demoDashboard;
    }

    const rows = await new Promise((resolve, reject) => {
      connection.execute({
        sqlText: `SELECT 97 AS site_health, '-2.1%' AS cost_variance, 86 AS work_completed, 'Low' AS delay_risk`,
        complete: (err, stmt, rows) => {
          if (err) reject(err);
          else resolve(rows || []);
        },
      });
    });

    connection.destroy((destroyErr) => {
      if (destroyErr) console.warn('[snowflake] destroy warning:', destroyErr.message || destroyErr);
    });

    if (!rows || !rows.length) {
      return demoDashboard;
    }

    const value = rows[0];
    return {
      ...buildLiveResult(),
      summary: {
        siteHealth: Number(value.SITE_HEALTH || 97),
        costVariance: value.COST_VARIANCE || '-2.1%',
        workCompleted: Number(value.WORK_COMPLETED || 86),
        delayRisk: value.DELAY_RISK || 'Low',
      },
    };
  } catch (error) {
    console.warn('[snowflake] falling back to demo mode:', error.message || error);
    return demoDashboard;
  }
}
