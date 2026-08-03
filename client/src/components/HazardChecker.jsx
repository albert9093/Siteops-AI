import { useState } from 'react';
import { inspectSitePhoto } from '../lib/api.js';

const SEVERITY_STYLES = {
  low: 'bg-moss-50 text-moss-700 border-moss-200',
  medium: 'bg-brown-50 text-brown-700 border-brown-200',
  high: 'bg-brown-100 text-brown-800 border-brown-300',
  critical: 'bg-red-50 text-red-700 border-red-200',
};

const RISK_STYLES = {
  low: 'bg-moss-600 text-white',
  medium: 'bg-brown-500 text-white',
  high: 'bg-brown-700 text-white',
  critical: 'bg-red-600 text-white',
};

export default function HazardChecker() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const onSelect = (f) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) {
      setError('Please upload an image file (jpg, png, webp).');
      return;
    }
    setError(null);
    setResult(null);
    setFile(f);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result);
    reader.readAsDataURL(f);
  };

  const run = async () => {
    if (!file || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await inspectSitePhoto({ file });
      setResult(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <section className="lg:col-span-2 space-y-4">
        <div className="card p-5">
          <p className="section-title">Site photo</p>
          <p className="text-xs text-brown-500 mt-1">
            Upload a photo from the site. The model inspects PPE, fall protection, scaffolding,
            housekeeping, electrical, and fire. Every finding opens a safety ticket.
          </p>

          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const f = e.dataTransfer.files?.[0];
              onSelect(f);
            }}
            className={`mt-4 block rounded-2xl border-2 border-dashed p-4 text-center cursor-pointer transition ${
              dragOver ? 'border-moss-400 bg-moss-50' : 'border-cream-200 hover:border-moss-300 bg-cream-50'
            }`}
          >
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => onSelect(e.target.files?.[0])}
            />
            {preview ? (
              <img src={preview} alt="site preview" className="max-h-72 mx-auto rounded-xl" />
            ) : (
              <div className="py-8">
                <div className="mx-auto h-12 w-12 rounded-2xl bg-moss-50 text-moss-600 grid place-items-center">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 16V4m0 0-4 4m4-4 4 4M4 20h16" />
                  </svg>
                </div>
                <p className="mt-3 text-sm text-brown-700 font-medium">Drop a site photo here</p>
                <p className="text-xs text-brown-500">or click to browse · JPG / PNG / WebP</p>
              </div>
            )}
          </label>

          <div className="mt-3 flex items-center gap-2">
            <button onClick={run} className="btn-moss" disabled={!file || busy}>
              {busy ? 'Inspecting…' : 'Run safety check'}
            </button>
            <button
              onClick={() => {
                setFile(null);
                setPreview(null);
                setResult(null);
                setError(null);
              }}
              className="btn-secondary"
              disabled={busy}
            >
              Clear
            </button>
          </div>

          {error && (
            <p className="mt-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
        </div>

        <div className="card p-5">
          <p className="section-title">Tip</p>
          <p className="text-xs text-brown-500 mt-2">
            For best results, capture: workers in the frame, ground level, scaffolding / trenches /
            electrical panels in view, and good daylight. The model only flags what it can see.
          </p>
        </div>
      </section>

      <section className="lg:col-span-3 space-y-4">
        {!result && !busy && (
          <div className="card p-8 text-center text-brown-500">
            <p className="section-title">No photo analyzed yet</p>
            <p className="mt-2 text-sm">Upload a site photo and click <em>Run safety check</em>.</p>
          </div>
        )}
        {busy && (
          <div className="card p-6 space-y-3">
            <div className="h-4 w-1/3 rounded shimmer" />
            <div className="h-3 w-2/3 rounded shimmer" />
            <div className="h-3 w-1/2 rounded shimmer" />
            <p className="text-xs text-brown-500 mt-2">Inspecting image…</p>
          </div>
        )}
        {result?.parsed && <HazardReport result={result} preview={preview} />}
        {result && result.parsed === false && (
          <div className="card p-5">
            <p className="section-title">Model returned free-form text</p>
            <pre className="text-xs text-brown-700 whitespace-pre-wrap mt-2">{result.raw}</pre>
          </div>
        )}
      </section>
    </div>
  );
}

function HazardReport({ result, preview }) {
  const r = result.report;
  return (
    <>
      <div className="card-lift p-5 bg-gradient-to-br from-white via-cream-50 to-brown-50/40">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="section-title">Overall risk</p>
            <h3 className="h-display text-2xl mt-1">{(r.overall_risk || 'low').toUpperCase()}</h3>
            <p className="text-brown-700 mt-2 leading-relaxed">{r.summary}</p>
          </div>
          <span
            className={`pill px-3 py-1.5 ${RISK_STYLES[r.overall_risk] || RISK_STYLES.medium} border-transparent`}
          >
            {(r.findings || []).length} findings
          </span>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between">
          <p className="section-title">Safety ticket</p>
          <span className="pill bg-moss-50 text-moss-700 border-moss-100">
            <span className="h-1.5 w-1.5 rounded-full bg-moss-500" />
            {result.ticket?.id} · {result.ticket?.status}
          </span>
        </div>
        <p className="text-xs text-brown-500 mt-1">
          Logged for the site safety officer. Attach additional photos / notes in your safety log.
        </p>
      </div>

      <div className="card p-5">
        <p className="section-title">Findings</p>
        {(r.findings || []).length === 0 ? (
          <p className="text-sm text-brown-600 mt-3">
            No safety violations visible. ✅ Remember to keep up daily PPE checks and weekly
            scaffolding inspections.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {(r.findings || []).map((f, i) => (
              <li
                key={i}
                className={`rounded-2xl border px-4 py-3 ${
                  SEVERITY_STYLES[f.severity] || SEVERITY_STYLES.medium
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="pill bg-white/60 border border-current/20 text-current">
                    {f.severity}
                  </span>
                  <span className="pill bg-white/60 border border-current/20 text-current">
                    {f.category}
                  </span>
                  {f.citation && (
                    <span className="text-[11px] text-current/80 ml-auto">{f.citation}</span>
                  )}
                </div>
                <p className="font-semibold mt-2">{f.title}</p>
                <p className="text-sm mt-1 text-current/90">{f.description}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {(r.positive_observations || []).length > 0 && (
        <div className="card p-5">
          <p className="section-title">Positive observations</p>
          <ul className="mt-2 space-y-1.5 text-sm text-brown-700">
            {r.positive_observations.map((p, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-moss-600">✓</span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
