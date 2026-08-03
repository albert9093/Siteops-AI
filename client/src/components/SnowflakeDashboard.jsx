import { useEffect, useState } from 'react';
import { getSnowflakeDashboard } from '../lib/api.js';

export default function SnowflakeDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getSnowflakeDashboard()
      .then((result) => {
        if (active) setData(result);
      })
      .catch(() => {
        if (active) setData({ mode: 'demo', note: 'Unable to load dashboard; showing demo data.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="card p-6">
          <div className="shimmer h-6 w-40 rounded-md" />
          <div className="mt-4 shimmer h-10 w-2/3 rounded-md" />
          <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="shimmer h-24 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <section className="card-lift p-6 lg:p-8 bg-gradient-to-br from-white via-sky-50 to-moss-50/30">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <p className="section-title">Snowflake insight layer</p>
            <h2 className="h-display text-3xl lg:text-4xl mt-2">Construction performance dashboard</h2>
            <p className="text-brown-500 mt-2 max-w-2xl">
              Snowflake is used as the analytical layer for project health, cost variance, progress tracking,
              and regional workload monitoring across live or demo construction datasets.
            </p>
          </div>
          <div className="rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2 text-sm text-sky-800">
            {data.mode === 'live' ? 'Live Snowflake connection' : 'Demo mode'}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {data.kpis?.map((kpi) => (
          <div key={kpi.label} className="card p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-wider text-brown-400">{kpi.label}</p>
              <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${kpi.tone === 'moss' ? 'bg-moss-50 text-moss-700' : 'bg-brown-50 text-brown-700'}`}>
                {kpi.delta}
              </span>
            </div>
            <p className="mt-4 text-3xl h-display">{kpi.value}</p>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-[1.2fr_0.8fr] gap-5">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="section-title">Weekly progress</p>
            <span className="text-sm text-brown-500">{data.summary?.workCompleted}% complete</span>
          </div>

          <div className="mt-6 flex items-end gap-3 h-52">
            {data.trend?.map((point) => (
              <div key={point.day} className="flex-1 flex flex-col items-center gap-2">
                <div className="w-full flex items-end justify-center h-40">
                  <div
                    className="w-full rounded-t-xl bg-gradient-to-t from-moss-500 to-sky-400"
                    style={{ height: `${point.progress}%` }}
                    title={`${point.day}: ${point.progress}% complete`}
                  />
                </div>
                <span className="text-[11px] text-brown-400">{point.day}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <p className="section-title">Summary</p>
          <div className="mt-5 space-y-4">
            <div>
              <p className="text-xs text-brown-400 uppercase">Site health</p>
              <p className="h-display text-3xl">{data.summary?.siteHealth}%</p>
            </div>
            <div>
              <p className="text-xs text-brown-400 uppercase">Cost variance</p>
              <p className="h-display text-2xl">{data.summary?.costVariance}</p>
            </div>
            <div>
              <p className="text-xs text-brown-400 uppercase">Delay risk</p>
              <p className="text-lg font-semibold text-moss-700">{data.summary?.delayRisk}</p>
            </div>
          </div>
          <div className="mt-5 rounded-xl bg-cream-50 border border-cream-200 p-3 text-sm text-brown-600">
            {data.note}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card p-5">
          <p className="section-title">Regional overview</p>
          <div className="mt-4 space-y-3">
            {data.regions?.map((region) => (
              <div key={region.name} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-brown-700">{region.name}</span>
                  <span className="text-brown-400">{region.health}</span>
                </div>
                <div className="h-2.5 rounded-full bg-cream-100 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-moss-500 to-sky-400" style={{ width: `${region.progress}%` }} />
                </div>
                <div className="flex justify-between text-[11px] text-brown-400">
                  <span>{region.progress}% complete</span>
                  <span>{region.cost}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <p className="section-title">Trade workload</p>
          <div className="mt-4 space-y-3">
            {data.workload?.map((trade) => (
              <div key={trade.trade} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-brown-700">{trade.trade}</span>
                  <span className="text-brown-400">{trade.status}</span>
                </div>
                <div className="h-2.5 rounded-full bg-cream-100 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-brown-400 to-moss-500" style={{ width: `${trade.pct}%` }} />
                </div>
                <div className="text-[11px] text-brown-400 text-right">{trade.pct}%</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="card p-5">
        <p className="section-title">Snowflake + CocoCLI context</p>
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-5 text-sm text-brown-600">
          <div>
            <h3 className="h-display text-lg mb-2">Snowflake</h3>
            <p>
              Snowflake is a cloud data warehouse that stores structured and semi-structured data, enables
              SQL analytics, and supports secure shared workloads for BI and operational reporting. In a
              construction context, it can centralize cost, schedule, procurement, and safety data so teams
              can query live trends across projects and sites.
            </p>
          </div>
          <div>
            <h3 className="h-display text-lg mb-2">CocoCLI</h3>
            <p>
              CocoCLI is a command-layer pattern for lightweight operational tooling: concise, repeatable CLI
              commands that help teams invoke queries, sync datasets, and monitor warehouse jobs. In modern
              platform work, it can reduce manual steps when moving data from source systems into Snowflake
              for analysis and dashboards.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
