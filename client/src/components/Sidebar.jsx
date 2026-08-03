const ITEMS = [
  { id: 'dashboard', label: 'Overview', icon: 'home' },
  { id: 'codes', label: 'Code & Spec Q&A', icon: 'book' },
  { id: 'delays', label: 'Delay Mapper', icon: 'graph' },
  { id: 'hazards', label: 'Hazard Checker', icon: 'shield' },
  { id: 'snowflake', label: 'Snowflake Analytics', icon: 'snow' },
];

const Icon = ({ name, className = 'h-5 w-5' }) => {
  const paths = {
    home: 'M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-8.5Z',
    book: 'M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5V4.5Zm0 17A2.5 2.5 0 0 1 6.5 19H20v2H6.5A2.5 2.5 0 0 1 4 18.5v-2.5',
    graph: 'M4 19V5m0 14h16M8 15V9m4 6V11m4 4V7',
    shield: 'M12 3 4 6v6c0 5 3.5 8.5 8 9 4.5-.5 8-4 8-9V6l-8-3Z',
    snow: 'M12 2.5v2.3m0 16.4v2.3M4.7 4.7l1.7 1.7m11.9 11.9 1.7 1.7M2.5 12h2.3m16.4 0h2.3M4.7 19.3l1.7-1.7m11.9-11.9 1.7-1.7M8 12a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z',
  };
  const p = paths[name] || paths.home;
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={p} />
    </svg>
  );
};

export default function Sidebar({ view, setView, health }) {
  return (
    <aside className="hidden md:flex w-64 lg:w-72 shrink-0 flex-col border-r border-cream-200 bg-white">
      <div className="px-6 py-6 flex items-center gap-3 border-b border-cream-200">
        <div className="h-10 w-10 rounded-2xl bg-brown-600 grid place-items-center text-white shadow-soft">
          <svg viewBox="0 0 64 64" className="h-7 w-7">
            <path d="M12 46 L32 14 L52 46 Z" fill="#FDFCF8" />
            <rect x="26" y="36" width="12" height="10" fill="#8FB574" />
          </svg>
        </div>
        <div>
          <p className="h-display text-lg leading-tight">SiteSpec</p>
          <p className="text-[11px] text-brown-400 -mt-0.5">Safety & Specs Copilot</p>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {ITEMS.map((it) => {
          const active = view === it.id;
          return (
            <button
              key={it.id}
              onClick={() => setView(it.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                active
                  ? 'bg-moss-50 text-moss-700 border border-moss-200'
                  : 'text-brown-600 hover:bg-cream-100 border border-transparent'
              }`}
            >
              <Icon name={it.icon} className={`h-5 w-5 ${active ? 'text-moss-600' : 'text-brown-400'}`} />
              {it.label}
            </button>
          );
        })}
      </nav>

      <div className="p-4 m-3 rounded-2xl border border-cream-200 bg-cream-50">
        <p className="section-title">RAG corpus</p>
        <p className="text-xs text-brown-500 mt-1">
          Indexed building codes, OSHA standards, NFPA, Eurocode, ACI specs. Retrieved per query,
          cited in every answer.
        </p>
      </div>

      <div className="px-5 py-4 border-t border-cream-200 text-[11px] text-brown-400">
        {health ? (
          <span>API: {health.ok ? 'connected' : 'offline'}</span>
        ) : (
          <span>checking…</span>
        )}
      </div>
    </aside>
  );
}
