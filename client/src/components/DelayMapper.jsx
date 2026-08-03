import { useMemo, useState } from 'react';
import { analyzeDelays, deleteDocument, uploadDocument } from '../lib/api.js';

const SAMPLE_LOGS = `Day 1 — Foundation
- Excavation crew finished footing pours for Building A on schedule.
- Concrete supplier delivered 7 yd³ short; pour for footing F-12 was held back.

Day 3 — Framing
- Lumber delivery was 2 days late; framing on Level 1 west wing stalled.
- Electrical rough-in started on Level 1 east wing as planned.

Day 5 — MEP rough-in
- Electrical subcontractor reports they cannot start Level 2 rough-in until
  Level 1 framing inspection is signed off (dependency).
- Plumbing rough-in finished on Level 1 east wing, waiting on Level 1 west wing
  to finish framing (dependency).

Day 7 — Inspections + drywall
- Framing inspection on Level 1 west wing failed; 2 corrections required.
- Drywall crew is on site but cannot begin because (a) electrical rough-in is
  still incomplete on Level 1 west wing, and (b) framing rework is ongoing.

Day 8 — Risk
- Project manager: target substantial completion is Day 45. Critical path is
  currently: Framing Lvl1 west → Electrical rough-in Lvl1 west → Drywall Lvl1
  west → Paint Lvl1 west → Flooring Lvl1 west. About 6 days of slip.

Day 9 — Reshuffle request
- Need a plan to recover the schedule. Can we rotate the drywall crew to Level 2
  while Level 1 west is being closed out?`;

const STATUS_STYLES = {
  'on-track': 'bg-moss-50 text-moss-700 border-moss-200',
  delayed: 'bg-brown-50 text-brown-700 border-brown-200',
  blocked: 'bg-brown-100 text-brown-800 border-brown-300',
  done: 'bg-cream-100 text-brown-500 border-cream-200',
};

const RISK_STYLES = {
  low: 'bg-moss-50 text-moss-700 border-moss-200',
  medium: 'bg-brown-50 text-brown-700 border-brown-200',
  high: 'bg-brown-100 text-brown-800 border-brown-300',
  critical: 'bg-red-50 text-red-700 border-red-200',
};

const REGIONS = [
  'Colombo',
  'Gampaha',
  'Kalutara',
  'Galle',
  'Matara',
  'Ratnapura',
  'Kandy',
  'Nuwara Eliya',
  'Kurunegala',
  'Anuradhapura',
  'Polonnaruwa',
  'Jaffna',
  'Trincomalee',
  'Batticaloa',
  'Hambantota',
  'Negombo',
];

export default function DelayMapper() {
  const [logs, setLogs] = useState(SAMPLE_LOGS);
  const [region, setRegion] = useState('Colombo');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);

  const selectedDocumentIds = useMemo(
    () => attachments.map((item) => item.id),
    [attachments]
  );

  const run = async () => {
    if (!logs.trim() && selectedDocumentIds.length === 0) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await analyzeDelays({ logs, region, documentIds: selectedDocumentIds });
      setResult(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAttachmentUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    setUploading(true);
    setError(null);
    try {
      const uploaded = [];
      for (const file of files) {
        const doc = await uploadDocument(file);
        uploaded.push({ id: doc.id, filename: doc.filename, type: file.type || 'file' });
      }
      setAttachments((prev) => [...prev, ...uploaded]);
    } catch (e) {
      setError(e.message);
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const removeAttachment = async (id) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
    try {
      await deleteDocument(id);
    } catch {
      // Ignore delete failures here; the document may already be orphaned in the session store.
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <section className="lg:col-span-2 space-y-4">
        <div className="card p-5">
          <p className="section-title">Daily site logs</p>
          <p className="text-xs text-brown-500 mt-1">
            Paste one or more daily logs or attach PDF/image/site notes. The model detects cascading
            dependencies, builds the critical path, and proposes concrete reshuffle actions using the
            selected region's current monsoon season and live rain forecast.
          </p>
          <label className="block mt-3">
            <span className="text-xs font-medium text-brown-600">Site region (Sri Lanka)</span>
            <select
              className="textarea mt-1 h-[42px] py-2"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>

          <div className="mt-3 rounded-xl border border-dashed border-cream-300 bg-cream-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-brown-700">Log attachments</p>
                <p className="text-[11px] text-brown-500">PDF, image, or text files are included in the delay analysis.</p>
              </div>
              <label className="btn-secondary cursor-pointer">
                <input type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.log,.csv,.md,.json" className="hidden" onChange={handleAttachmentUpload} />
                {uploading ? 'Uploading…' : 'Upload files'}
              </label>
            </div>

            {attachments.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {attachments.map((item) => (
                  <span key={item.id} className="inline-flex items-center gap-2 rounded-full border border-moss-200 bg-moss-50 px-2.5 py-1 text-xs text-moss-700">
                    {item.filename}
                    <button type="button" onClick={() => removeAttachment(item.id)} className="text-moss-700 hover:text-moss-900">×</button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <textarea
            className="textarea mt-3 font-mono text-[12.5px] leading-relaxed"
            rows={20}
            value={logs}
            onChange={(e) => setLogs(e.target.value)}
            placeholder="Paste daily logs here…"
          />
          <div className="mt-3 flex items-center gap-2">
            <button onClick={run} className="btn-primary" disabled={busy || uploading}>
              {busy ? 'Analyzing…' : 'Analyze dependencies'}
            </button>
            <button onClick={() => { setLogs(''); setAttachments([]); setResult(null); }} className="btn-secondary" disabled={busy || uploading}>
              Clear
            </button>
            <button onClick={() => { setLogs(SAMPLE_LOGS); setAttachments([]); setResult(null); }} className="btn-secondary" disabled={busy || uploading}>
              Reset sample
            </button>
          </div>
          {error && (
            <p className="mt-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
        </div>
      </section>

      <section className="lg:col-span-3 space-y-4">
        {!result && !busy && (
          <div className="card p-8 text-center text-brown-500">
            <p className="section-title">Awaiting logs</p>
            <p className="mt-2 text-sm">Paste a daily log on the left and click <em>Analyze dependencies</em>.</p>
          </div>
        )}
        {busy && (
          <div className="card p-6 space-y-3">
            <div className="h-4 w-1/3 rounded shimmer" />
            <div className="h-3 w-2/3 rounded shimmer" />
            <div className="h-3 w-1/2 rounded shimmer" />
            <div className="h-3 w-3/4 rounded shimmer" />
            <p className="text-xs text-brown-500 mt-2">Building dependency graph + critical path…</p>
          </div>
        )}
        {result?.parsed && <AnalysisView analysis={result.analysis} weatherContext={result.weatherContext} />}
        {result && result.parsed === false && (
          <>
            {result.weatherContext && (
              <WeatherPanel
                weatherContext={result.weatherContext}
                weatherImpact={result.analysis?.weather_impact || null}
              />
            )}
            <div className="card p-5">
              <p className="section-title">Model returned free-form text</p>
              <pre className="text-xs text-brown-700 whitespace-pre-wrap mt-2">{result.raw}</pre>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function AnalysisView({ analysis, weatherContext }) {
  const a = analysis;
  return (
    <>
      <div className="card p-5">
        <div className="flex items-center justify-between">
          <p className="section-title">PM summary</p>
          <span className="pill bg-moss-50 text-moss-700 border-moss-100">
            <span className="h-1.5 w-1.5 rounded-full bg-moss-500" />
            Plan ready
          </span>
        </div>
        <p className="text-brown-700 mt-2 leading-relaxed">{a.summary}</p>
      </div>

      {(weatherContext || a.weather_impact) && (
        <WeatherPanel weatherContext={weatherContext} weatherImpact={a.weather_impact} />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card p-5">
          <p className="section-title">Trades</p>
          <ul className="mt-3 space-y-2">
            {(a.trades || []).map((t, i) => (
              <li key={i} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-brown-400" />
                  <span className="font-medium text-brown-800">{t.name}</span>
                </div>
                <span className={`pill ${STATUS_STYLES[t.status] || STATUS_STYLES['on-track']}`}>
                  {t.status}
                  {typeof t.delay_days === 'number' && t.delay_days > 0 && ` · ${t.delay_days}d`}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-5">
          <p className="section-title">Critical path</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {(a.critical_path || []).map((step, i, arr) => (
              <div key={i} className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-brown-600 text-white text-xs font-medium">
                  {step}
                </span>
                {i < arr.length - 1 && <span className="text-brown-400">→</span>}
              </div>
            ))}
          </div>

          <p className="section-title mt-5">Dependencies</p>
          <ul className="mt-2 space-y-1.5 text-sm text-brown-700">
            {(a.dependencies || []).map((d, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-brown-400">↳</span>
                <span>
                  <strong>{d.from}</strong> → <strong>{d.to}</strong>
                  {d.reason && <span className="text-brown-500"> · {d.reason}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card p-5">
        <p className="section-title">Risks</p>
        <ul className="mt-3 space-y-2">
          {(a.risks || []).map((r, i) => (
            <li
              key={i}
              className={`rounded-xl border px-3 py-2.5 text-sm flex items-start gap-3 ${
                RISK_STYLES[r.level] || RISK_STYLES.medium
              }`}
            >
              <span className="pill border-current/20 bg-white/50 text-current border">{r.level}</span>
              <div>
                <p className="font-medium">{r.trade}</p>
                <p className="text-current/90">{r.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="card-lift p-5">
        <p className="section-title">Recommended reshuffle</p>
        <ul className="mt-3 space-y-3">
          {(a.recommendations || []).map((r, i) => (
            <li key={i} className="rounded-xl border border-moss-100 bg-moss-50/40 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-medium text-brown-800">{r.action}</p>
                <span className="pill bg-moss-600 text-white border-moss-700">
                  save ~{r.expected_saved_days}d
                </span>
              </div>
              <p className="text-xs text-brown-500 mt-1">
                Trade: <strong className="text-brown-700">{r.trade}</strong> · {r.rationale}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

function WeatherPanel({ weatherContext, weatherImpact }) {
  const wc = weatherContext;
  const wi = weatherImpact;
  const riskLevel = wi?.risk_level || wc?.baselineRiskLevel || 'low';

  return (
    <div className={`rounded-2xl border p-5 ${RISK_STYLES[riskLevel] || RISK_STYLES.low}`}>
      <div className="flex items-center justify-between flex-wrap gap-2">
        <p className="section-title !text-current">🌧️ Monsoon & weather risk</p>
        <span className="pill border-current/20 bg-white/50 text-current border">{riskLevel} risk</span>
      </div>

      {wc && (
        <p className="text-sm mt-2 text-current/90">
          {wc.region}
          {wc.assumedRegion ? ' (assumed)' : ''} · {wc.zone} · <strong>{wc.season}</strong>
          {wc.forecastAvailable
            ? ` · ${wc.wetDayCount} of the next 7 days show significant rain`
            : ' · live forecast unavailable, using seasonal baseline only'}
        </p>
      )}

      {wi?.summary && <p className="text-sm mt-2 text-current/90">{wi.summary}</p>}

      {wc?.current && (
        <div className="mt-3 rounded-xl bg-white/50 border border-current/15 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-current/70">Current conditions</p>
          <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm text-current/90">
            <div className="rounded-lg bg-white/60 px-2.5 py-2">
              <p className="text-[10px] uppercase tracking-wide text-current/60">Temp</p>
              <p className="mt-1 font-semibold">{wc.current.tempC}°C</p>
            </div>
            <div className="rounded-lg bg-white/60 px-2.5 py-2">
              <p className="text-[10px] uppercase tracking-wide text-current/60">Condition</p>
              <p className="mt-1 font-semibold">{wc.current.condition}</p>
            </div>
            <div className="rounded-lg bg-white/60 px-2.5 py-2">
              <p className="text-[10px] uppercase tracking-wide text-current/60">Rain</p>
              <p className="mt-1 font-semibold">{wc.current.precipitationMm} mm</p>
            </div>
            <div className="rounded-lg bg-white/60 px-2.5 py-2">
              <p className="text-[10px] uppercase tracking-wide text-current/60">Wind</p>
              <p className="mt-1 font-semibold">{wc.current.windKph} kph</p>
            </div>
          </div>
        </div>
      )}

      {wc?.forecast?.length > 0 && (
        <div className="mt-3 rounded-xl bg-white/50 border border-current/15 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-current/70">7-day outlook</p>
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
            {wc.forecast.slice(0, 3).map((day, idx) => (
              <div key={`${day.date}-${idx}`} className="rounded-lg bg-white/60 px-2.5 py-2 text-sm text-current/90">
                <p className="text-[10px] uppercase tracking-wide text-current/60">
                  {new Date(day.date).toLocaleDateString('en-GB', { month: 'short', day: 'numeric' })}
                </p>
                <p className="mt-1 font-semibold">{day.precipitationMm ?? 0} mm</p>
                <p className="text-current/70">{day.precipitationProbability ?? 0}% rain</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {wi?.weather_sensitive_trades?.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-current/70">
            Weather-sensitive trades
          </p>
          <ul className="mt-1.5 space-y-1">
            {wi.weather_sensitive_trades.map((t, i) => (
              <li key={i} className="text-sm text-current/90">
                <strong>{t.trade}</strong> — {t.sensitivity} sensitivity
                {t.note && <span className="text-current/70"> · {t.note}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {wi?.schedule_adjustments?.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-current/70">
            Monsoon-driven schedule adjustments
          </p>
          <ul className="mt-1.5 space-y-2">
            {wi.schedule_adjustments.map((r, i) => (
              <li key={i} className="rounded-xl bg-white/50 px-3 py-2 text-sm">
                <p className="font-medium text-current">{r.action}</p>
                <p className="text-xs text-current/70 mt-0.5">
                  Trade: <strong>{r.trade}</strong> · {r.rationale}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {wc?.wetDates?.length > 0 && (
        <p className="text-xs mt-3 text-current/70">
          Forecasted wet dates: {wc.wetDates.join(', ')}
        </p>
      )}
    </div>
  );
}
