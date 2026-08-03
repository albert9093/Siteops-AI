import { useEffect, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import CodeCopilot from './components/CodeCopilot.jsx';
import DelayMapper from './components/DelayMapper.jsx';
import HazardChecker from './components/HazardChecker.jsx';
import Dashboard from './components/Dashboard.jsx';
import SnowflakeDashboard from './components/SnowflakeDashboard.jsx';
import { getHealth } from './lib/api.js';

const VIEWS = {
  dashboard: { label: 'Overview', Component: Dashboard },
  codes: { label: 'Code & Spec Q&A', Component: CodeCopilot },
  delays: { label: 'Delay Mapper', Component: DelayMapper },
  hazards: { label: 'Hazard Checker', Component: HazardChecker },
  snowflake: { label: 'Snowflake Analytics', Component: SnowflakeDashboard },
};

export default function App() {
  const [view, setView] = useState('dashboard');
  const [health, setHealth] = useState(null);

  useEffect(() => {
    getHealth().then(setHealth);
  }, []);

  const Active = VIEWS[view].Component;

  return (
    <div className="min-h-screen flex bg-cream-50 text-brown-800">
      <Sidebar view={view} setView={setView} health={health} />
      <main className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-10 bg-cream-50/80 backdrop-blur border-b border-cream-200">
          <div className="px-6 lg:px-10 py-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-moss-700 font-semibold tracking-widest uppercase">
                Construction & Engineering
              </p>
              <h1 className="h-display text-2xl lg:text-3xl">{VIEWS[view].label}</h1>
            </div>
            <div className="flex items-center gap-3">
              <HealthPill health={health} />
            </div>
          </div>
        </header>
        <div className="flex-1 px-6 lg:px-10 py-8 max-w-[1400px] w-full mx-auto">
          <Active setView={setView} />
        </div>
        <footer className="px-6 lg:px-10 py-6 text-xs text-brown-400 border-t border-cream-200">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              SiteSpec Copilot · prototype · powered by Groq ({health?.model || 'openai/gpt-oss-120b'})
            </span>
            <span>Light theme · brown + white + green</span>
          </div>
        </footer>
      </main>
    </div>
  );
}

function HealthPill({ health }) {
  if (!health) {
    return (
      <span className="pill bg-cream-100 text-brown-500 border-cream-200">
        <span className="h-2 w-2 rounded-full bg-brown-300" /> checking…
      </span>
    );
  }
  const ok = health.ok && health.hasKey;
  return (
    <span
      className={`pill ${
        ok ? 'bg-moss-50 text-moss-700 border-moss-200' : 'bg-brown-50 text-brown-700 border-brown-200'
      }`}
      title={ok ? 'API ready' : 'GROQ_API_KEY missing — see .env'}
    >
      <span className={`h-2 w-2 rounded-full ${ok ? 'bg-moss-500' : 'bg-brown-400'}`} />
      {ok ? 'API ready' : 'Set GROQ_API_KEY'}
    </span>
  );
}
