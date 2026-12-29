import React, { useEffect, useState } from 'react';
import { getBenchmarks } from '../services/api';
import type { BenchmarkReport } from '../types';

export const Benchmarks: React.FC = () => {
  const [report, setReport] = useState<BenchmarkReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getBenchmarks()
      .then((res) => setReport(res))
      .finally(() => setLoading(false));
  }, []);

  const paths = Object.values(report?.gateway_benchmarks || {});
  const stages = Object.values(report?.micro_benchmarks || {});

  return (
    <div className="space-y-10">
      <header className="border-b border-[#171916]/15 pb-7">
        <div className="section-label mb-2">05 / Performance & Latency</div>
        <h1 className="font-serif text-4xl md:text-5xl font-normal text-[#171916] tracking-[-0.02em]">
          Gateway benchmarks
        </h1>
        <p className="mt-2 text-base text-[#171916]/80">
          Measured enforcement overhead across gateway decision paths and individual security layers.
        </p>
      </header>

      {loading ? (
        <div className="py-12 text-center text-[#4A4C46] text-base">Loading benchmarks…</div>
      ) : !report?.generated ? (
        <div className="border border-[#171916]/20 bg-[#EAE6DC]/55 p-8 space-y-2">
          <div className="font-serif text-3xl text-[#171916]">Benchmark report not generated yet</div>
          <p className="text-base text-[#171916]/80">
            Run <code className="font-mono text-sm">python -m evaluator.benchmark</code> from the
            project root to generate latency metrics.
          </p>
        </div>
      ) : (
        <>
          <section className="space-y-4">
            <div className="section-label">Gateway Path Latency (ms)</div>
            <div className="overflow-x-auto border border-[#171916]/15">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#EAE6DC]/80 border-b border-[#171916]/15">
                    <th className="py-3.5 px-5 section-label">Path</th>
                    <th className="py-3.5 px-5 section-label">Decision</th>
                    <th className="py-3.5 px-5 section-label text-right">Mean</th>
                    <th className="py-3.5 px-5 section-label text-right">Median</th>
                    <th className="py-3.5 px-5 section-label text-right">P95</th>
                    <th className="py-3.5 px-5 section-label text-right">P99</th>
                    <th className="py-3.5 px-5 section-label text-right">Ops/s</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#171916]/12 text-[14.5px]">
                  {paths.map((p) => (
                    <tr key={p.path_id} className="hover:bg-[#E4E7DC]/55 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-[#171916]">{p.name}</div>
                        <div className="font-mono text-[13px] text-[#4A4C46]">{p.decision_path}</div>
                      </td>
                      <td className="py-3.5 px-5 font-mono text-[13px] font-semibold text-[#2F3A24]">
                        {p.expected_decision}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-[13.5px] text-right">
                        {p.latency.mean_ms.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-[13.5px] text-right">
                        {p.latency.median_ms.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-[13.5px] text-right text-[#2F3A24] font-semibold">
                        {p.latency.p95_ms.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-[13.5px] text-right text-[#4A4C46]">
                        {p.latency.p99_ms.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-[13.5px] text-right">
                        {Math.round(p.latency.throughput_ops_per_sec).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-4">
            <div className="section-label">Stage Micro-Benchmarks (ms)</div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border border-[#171916]/15 bg-[#EAE6DC]/45">
              {stages.map((s, idx) => (
                <div
                  key={s.stage_id}
                  className={`p-6 border-[#171916]/15 hover:bg-[#E4E7DC]/55 transition-colors ${
                    idx % 3 !== 0 ? 'lg:border-l' : ''
                  } ${idx >= 3 ? 'lg:border-t' : ''} ${
                    idx % 2 === 1 ? 'md:border-l lg:border-l' : ''
                  } ${idx >= 2 ? 'border-t' : idx === 1 ? 'border-t md:border-t-0' : ''}`}
                >
                  <div className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#4A5638]">
                    {s.stage_id}
                  </div>
                  <div className="font-serif text-3xl text-[#171916] mt-1">{s.stage_name}</div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="font-serif text-4xl text-[#2F3A24]">
                      {s.latency.mean_ms.toFixed(3)}
                    </span>
                    <span className="font-mono text-xs text-[#4A4C46]">ms mean</span>
                  </div>
                  <div className="mt-2 font-mono text-[13px] text-[#4A4C46]">
                    p95 {s.latency.p95_ms.toFixed(3)} ms ·{' '}
                    {Math.round(s.latency.throughput_ops_per_sec).toLocaleString()} ops/s
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
