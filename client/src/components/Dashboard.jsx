const FEATURES = [
  {
    id: 'codes',
    title: 'Building Code & Spec Q&A',
    desc: 'Ask any site engineer question. Retrieval-Augmented Generation over IBC, OSHA, NFPA, ACI, Eurocode.',
    accent: 'moss',
    icon: 'book',
  },
  {
    id: 'delays',
    title: 'Delay & Dependency Mapper',
    desc: 'Paste daily site logs. Detects cascading subcontractor delays and recommends schedule reshuffles.',
    accent: 'brown',
    icon: 'graph',
  },
  {
    id: 'hazards',
    title: 'Visual Hazard & OSHA Checker',
    desc: 'Upload a site photo. Flags missing PPE, scaffold issues, fall-protection gaps. Auto-logs a safety ticket.',
    accent: 'moss',
    icon: 'shield',
  },
  {
    id: 'snowflake',
    title: 'Snowflake Analytics',
    desc: 'Render a dynamic construction performance dashboard from Snowflake data or a demo dataset for rapid stakeholder reviews.',
    accent: 'brown',
    icon: 'snow',
  },
];

const Icon = ({ name, className = 'h-5 w-5' }) => {
  const paths = {
    book: 'M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5V4.5Zm0 17A2.5 2.5 0 0 1 6.5 19H20v2H6.5A2.5 2.5 0 0 1 4 18.5v-2.5',
    graph: 'M4 19V5m0 14h16M8 15V9m4 6V11m4 4V7',
    shield: 'M12 3 4 6v6c0 5 3.5 8.5 8 9 4.5-.5 8-4 8-9V6l-8-3Z',
    snow: 'M12 2.5v2.3m0 16.4v2.3M4.7 4.7l1.7 1.7m11.9 11.9 1.7 1.7M2.5 12h2.3m16.4 0h2.3M4.7 19.3l1.7-1.7m11.9-11.9 1.7-1.7M8 12a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z',
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
};

export default function Dashboard({ setView }) {
  return (
    <div className="space-y-8">
      <section className="card-lift p-6 lg:p-8 bg-gradient-to-br from-white via-cream-50 to-moss-50/40">
        <p className="section-title">For site supervisors & project managers</p>
        <h2 className="h-display text-3xl lg:text-4xl mt-2 max-w-3xl">
          Building codes, daily-log delays, and site photos — answered in seconds.
        </h2>
        <p className="text-brown-500 mt-3 max-w-2xl">
          SiteSpec Copilot grounds every answer in your real reference documents, scans site
          photos for OSHA violations, and tells you which subcontractor is blocking whom — so you
          can move fast on the ground.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="btn-primary" onClick={() => setView('codes')}>
            Try Code Q&A
          </button>
          <button className="btn-secondary" onClick={() => setView('delays')}>
            Analyze a Daily Log
          </button>
          <button className="btn-moss" onClick={() => setView('hazards')}>
            Scan a Site Photo
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {FEATURES.map((f) => (
          <button
            key={f.id}
            onClick={() => setView(f.id)}
            className="text-left card p-5 hover:shadow-lift transition group"
          >
            <div className="flex items-center justify-between">
              <div
                className={`h-10 w-10 rounded-xl grid place-items-center ${
                  f.accent === 'moss' ? 'bg-moss-50 text-moss-700 border border-moss-100' : 'bg-brown-50 text-brown-700 border border-brown-100'
                }`}
              >
                <Icon name={f.icon} />
              </div>
              <span className="text-xs text-brown-400 group-hover:text-moss-600 transition">Open →</span>
            </div>
            <h3 className="h-display text-lg mt-4">{f.title}</h3>
            <p className="text-sm text-brown-500 mt-1.5 leading-relaxed">{f.desc}</p>
          </button>
        ))}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="card p-5">
          <p className="section-title">How RAG works here</p>
          <ol className="mt-3 text-sm text-brown-600 space-y-2 list-decimal pl-4">
            <li>Your question is tokenized.</li>
            <li>The top relevant excerpts (IBC / OSHA / ACI / NFPA / Eurocode) are retrieved.</li>
            <li>Excerpts + your question are sent to <code className="px-1.5 py-0.5 rounded bg-cream-100 text-brown-700 text-[12px]">openai/gpt-4o-mini</code> via GitHub Models.</li>
            <li>Answer returns with cited clause IDs.</li>
          </ol>
        </div>
        <div className="card p-5">
          <p className="section-title">Delay Mapper output</p>
          <p className="text-sm text-brown-600 mt-3">
            A JSON plan with: <strong>trades</strong>, <strong>dependencies</strong>,{' '}
            <strong>critical path</strong>, <strong>risks</strong>, and{' '}
            <strong>recommendations</strong>. Recommendations are concrete actions, not vague
            advice — “move drywall crew to Level 2 east wing while electrical finishes west wing”.
          </p>
        </div>
        <div className="card p-5">
          <p className="section-title">Hazard Checker</p>
          <p className="text-sm text-brown-600 mt-3">
            Upload any site photo. The model inspects PPE, fall protection, scaffolding, housekeeping,
            electrical, and fire. Every finding opens an{' '}
            <code className="px-1.5 py-0.5 rounded bg-cream-100 text-brown-700 text-[12px]">SAF-…</code>{' '}
            ticket in your safety log.
          </p>
        </div>
      </section>
    </div>
  );
}
