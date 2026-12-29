import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import {
  getDashboardSummary,
  getBenchmarks,
  getApprovals,
  getDecisions,
} from '../services/api';
import { PipelineVisualization } from '../components/PipelineVisualization';
import { AnimatedNumber } from '../components/AnimatedNumber';
import type { DashboardSummary, SecurityDecision } from '../types';

export const Overview: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary>({
    total: 0,
    allowed: 0,
    blocked: 0,
    approvals: 0,
  });
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [p95Latency, setP95Latency] = useState<number>(0);
  const [recentDecisions, setRecentDecisions] = useState<SecurityDecision[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      getDashboardSummary(),
      getApprovals(),
      getBenchmarks(),
      getDecisions(),
    ]).then(([sumRes, appRes, benchRes, decRes]) => {
      if (!active) return;
      if (sumRes.status === 'fulfilled') setSummary(sumRes.value);
      if (appRes.status === 'fulfilled') {
        setPendingCount(appRes.value.filter((a) => a.status === 'PENDING').length);
      }
      if (benchRes.status === 'fulfilled' && benchRes.value.gateway_benchmarks) {
        const paths = Object.values(benchRes.value.gateway_benchmarks);
        if (paths.length > 0) {
          const maxP95 = Math.max(...paths.map((p) => p.latency?.p95_ms || 0));
          setP95Latency(maxP95);
        }
      }
      if (decRes.status === 'fulfilled') {
        setRecentDecisions(decRes.value.slice(0, 6));
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const badgeStyle = (decision: SecurityDecision['final_decision']) => {
    if (decision === 'ALLOW') {
      return 'text-[#2F3A24] border-[#4A5638] bg-[#E4E7DC]';
    }
    if (decision === 'REQUIRE_APPROVAL') {
      return 'text-[#655436] border-[#B5A17B] bg-[#B5A17B]/20';
    }
    return 'text-[#A64B3C] border-[#A64B3C] bg-[#A64B3C]/10';
  };

  return (
    <div className="space-y-14">
      {/* Olive Accent Line Draw */}
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="h-[2px] w-full bg-[#4A5638] origin-left"
      />

      {/* Asymmetrical 12-Column Editorial Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end pb-12 border-b border-[#171916]/15">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-8"
        >
          <div className="section-label mb-5">01 / Runtime Security Boundary</div>
          <h1 className="font-serif text-[52px] sm:text-[64px] lg:text-[72px] leading-[1.0] tracking-[-0.025em] text-[#171916] font-normal">
            Where AI intent meets the{' '}
            <em className="italic font-normal text-[#4A5638]">boundary</em> of action.
          </h1>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-4 space-y-6 lg:border-l lg:border-[#171916]/15 lg:pl-8"
        >
          <p className="text-base leading-relaxed text-[#171916]/85">
            VETO intercepts every MCP tool invocation outside the LLM—enforcing cryptographic
            provenance, replay protection, session taint tracking, and human-approved sinks before
            any external service is contacted.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/decisions"
              className="btn-sweep inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold tracking-[0.04em]"
            >
              <span>Inspect Decisions</span>
              <ArrowUpRight size={16} />
            </Link>
            <Link
              to="/approvals"
              className="inline-flex items-center gap-2 px-5 py-3 border border-[#4A5638]/40 bg-[#E4E7DC]/60 text-sm font-semibold text-[#2F3A24] hover:bg-[#E4E7DC] transition-colors"
            >
              Approvals ({pendingCount})
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Oversized Serif KPI Strip */}
      <section aria-label="Key Security Metrics">
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#171916]/15 bg-[#EAE6DC]/55">
          {[
            {
              label: 'Total Decisions',
              value: summary.total,
              decimals: 0,
              suffix: '',
              note: `${summary.allowed} allowed`,
              accent: '#2F3A24',
            },
            {
              label: 'Blocked Attacks',
              value: summary.blocked,
              decimals: 0,
              suffix: '',
              note: 'Fail-closed enforcement',
              accent: '#A64B3C',
            },
            {
              label: 'P95 Latency',
              value: p95Latency,
              decimals: 1,
              suffix: ' ms',
              note: p95Latency > 0 ? 'Measured gateway path' : 'Run benchmark',
              accent: '#4A5638',
            },
            {
              label: 'Pending Approvals',
              value: pendingCount,
              decimals: 0,
              suffix: '',
              note: `${summary.approvals} total pauses`,
              accent: '#655436',
            },
          ].map((kpi, idx) => (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.4,
                delay: 0.3 + idx * 0.07,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={`p-6 md:p-8 hover:bg-[#E4E7DC]/55 transition-colors ${
                idx % 2 === 1 ? 'border-l border-[#171916]/15' : ''
              } ${idx >= 2 ? 'border-t lg:border-t-0 border-[#171916]/15' : ''} ${
                idx === 2 ? 'lg:border-l border-[#171916]/15' : ''
              }`}
            >
              <div className="section-label">{kpi.label}</div>
              <div
                className="font-serif text-[48px] sm:text-[60px] leading-none tracking-[-0.02em] mt-4"
                style={{ color: kpi.accent }}
              >
                {loading ? (
                  '—'
                ) : (
                  <AnimatedNumber value={kpi.value} decimals={kpi.decimals} suffix={kpi.suffix} />
                )}
              </div>
              <div className="mt-3 text-sm text-[#4A4C46]">{kpi.note}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Deep Olive Contrast Band: Architectural Pipeline SVG */}
      <section>
        <PipelineVisualization />
      </section>

      {/* Recent Decisions Ledger Preview */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#171916]/15 pb-4">
          <div>
            <div className="section-label">03 / Live Ledger Preview</div>
            <h2 className="font-serif text-3xl md:text-4xl text-[#171916] mt-1 font-normal">
              Recent gateway evaluations
            </h2>
          </div>
          <Link
            to="/audit"
            className="text-sm font-semibold text-[#4A5638] hover:text-[#2F3A24] inline-flex items-center gap-1 border-b border-[#4A5638]/50 pb-0.5 self-start sm:self-auto"
          >
            Full Audit Trail <ArrowUpRight size={15} />
          </Link>
        </div>

        <div className="overflow-x-auto border border-[#171916]/15">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#171916]/15 bg-[#EAE6DC]/75">
                <th className="py-3.5 px-5 section-label">Timestamp</th>
                <th className="py-3.5 px-5 section-label">Operation</th>
                <th className="py-3.5 px-5 section-label">Decision</th>
                <th className="py-3.5 px-5 section-label">Session Taint</th>
                <th className="py-3.5 px-5 section-label">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#171916]/12 text-[14.5px]">
              {recentDecisions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 px-5 text-center text-[#4A4C46]">
                    No audit events recorded yet.
                  </td>
                </tr>
              ) : (
                recentDecisions.map((ev) => (
                  <tr key={ev.event_id} className="hover:bg-[#E4E7DC]/55 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-[13px] text-[#4A4C46] whitespace-nowrap">
                      {new Date(ev.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-5 font-mono text-[13.5px] font-medium text-[#171916]">
                      {ev.operation}
                    </td>
                    <td className="py-3.5 px-5">
                      <span
                        className={`inline-block border px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-[0.08em] ${badgeStyle(
                          ev.final_decision
                        )}`}
                      >
                        {ev.final_decision}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 font-mono text-[13px]">
                      {ev.session?.tainted ? (
                        <span className="text-[#A64B3C] font-semibold">
                          TAINTED ({ev.session.taint_sources?.join(', ') || 'source'})
                        </span>
                      ) : (
                        <span className="text-[#4A5638]">clean</span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-[14px] text-[#171916]/85 font-mono">
                      {ev.reason}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
