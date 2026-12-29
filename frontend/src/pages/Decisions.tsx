import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { getDecisions } from '../services/api';
import type { SecurityDecision } from '../types';

const decisionPill = (decision: SecurityDecision['final_decision']) => {
  if (decision === 'ALLOW') return 'text-[#2F3A24] border-[#4A5638] bg-[#E4E7DC]';
  if (decision === 'REQUIRE_APPROVAL') return 'text-[#655436] border-[#B5A17B] bg-[#B5A17B]/20';
  return 'text-[#A64B3C] border-[#A64B3C] bg-[#A64B3C]/10';
};

export const Decisions: React.FC = () => {
  const [decisions, setDecisions] = useState<SecurityDecision[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'ALL' | 'ALLOW' | 'BLOCK' | 'REQUIRE_APPROVAL'>('ALL');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<SecurityDecision | null>(null);

  const load = () => {
    setRefreshing(true);
    getDecisions()
      .then((data) => {
        setDecisions(data);
        setError(null);
      })
      .catch((err) => setError(err.message || 'Failed to load decisions.'))
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return decisions.filter((d) => {
      if (filter !== 'ALL' && d.final_decision !== filter) return false;
      if (!q) return true;
      return (
        d.operation.toLowerCase().includes(q) ||
        d.reason.toLowerCase().includes(q) ||
        (d.session?.session_id || '').toLowerCase().includes(q) ||
        (d.replay?.request_id || '').toLowerCase().includes(q)
      );
    });
  }, [decisions, filter, query]);

  return (
    <div className="space-y-8">
      <header className="border-b border-[#171916]/15 pb-7 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className="section-label mb-2">02 / Security Decisions</div>
          <h1 className="font-serif text-4xl md:text-5xl font-normal text-[#171916] tracking-[-0.02em]">
            Runtime decision ledger
          </h1>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#4A5638]/40 bg-[#E4E7DC]/60 text-sm font-semibold text-[#2F3A24] hover:bg-[#4A5638] hover:text-[#F3F1E9] transition-colors self-start"
        >
          <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
          Refresh
        </button>
      </header>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {(['ALL', 'ALLOW', 'BLOCK', 'REQUIRE_APPROVAL'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] border transition-colors ${
                filter === f
                  ? 'bg-[#2F3A24] text-[#F3F1E9] border-[#2F3A24]'
                  : 'bg-transparent text-[#171916] border-[#171916]/20 hover:bg-[#E4E7DC]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4A4C46]"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter operation, reason, ID…"
            className="w-full pl-10 pr-4 py-2.5 bg-[#F3F1E9] border border-[#171916]/25 text-[15px] placeholder:text-[#4A4C46]/70 focus:outline-none focus:border-[#4A5638]"
          />
        </div>
      </div>

      {error && (
        <div className="border border-[#A64B3C] bg-[#A64B3C]/10 px-5 py-3.5 text-[15px] text-[#A64B3C]">
          {error}
        </div>
      )}

      <div className="overflow-x-auto border border-[#171916]/15">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#EAE6DC]/80 border-b border-[#171916]/15">
              <th className="py-3.5 px-5 section-label">Time</th>
              <th className="py-3.5 px-5 section-label">Operation</th>
              <th className="py-3.5 px-5 section-label">Decision</th>
              <th className="py-3.5 px-5 section-label">Session Taint</th>
              <th className="py-3.5 px-5 section-label">Risk</th>
              <th className="py-3.5 px-5 section-label">Reason</th>
              <th className="py-3.5 px-5 section-label text-right">Downstream</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#171916]/12 text-[14.5px]">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-[#4A4C46] text-base">
                  Loading decisions…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-[#4A4C46] text-base">
                  No matching decisions found.
                </td>
              </tr>
            ) : (
              filtered.map((ev) => (
                <tr
                  key={ev.event_id}
                  onClick={() => setSelected(selected?.event_id === ev.event_id ? null : ev)}
                  className="hover:bg-[#E4E7DC]/55 transition-colors cursor-pointer"
                >
                  <td className="py-3.5 px-5 font-mono text-[13px] text-[#4A4C46] whitespace-nowrap">
                    {new Date(ev.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="py-3.5 px-5 font-mono text-[13.5px] font-medium text-[#171916]">
                    {ev.operation}
                  </td>
                  <td className="py-3.5 px-5">
                    <span
                      className={`inline-block border px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-[0.08em] ${decisionPill(
                        ev.final_decision
                      )}`}
                    >
                      {ev.final_decision}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 font-mono text-[13px]">
                    {ev.session?.tainted ? (
                      <span className="text-[#A64B3C] font-semibold">
                        TAINTED · {ev.session.taint_sources?.join(', ') || 'external'}
                      </span>
                    ) : (
                      <span className="text-[#4A5638]">clean</span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 font-mono text-[13px] text-[#171916]/85">
                    {ev.risk?.level || '—'}
                  </td>
                  <td className="py-3.5 px-5 font-mono text-[13.5px] text-[#171916]/85">
                    {ev.reason}
                  </td>
                  <td className="py-3.5 px-5 font-mono text-[13px] font-semibold text-right">
                    <span className={ev.downstream_executed ? 'text-[#2F3A24]' : 'text-[#4A4C46]'}>
                      {ev.downstream_executed ? 'EXECUTED' : 'BLOCKED'}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="border border-[#4A5638]/40 bg-[#E4E7DC]/45 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#171916]/15 pb-3">
            <div>
              <div className="section-label">Event Detail</div>
              <div className="font-mono text-sm text-[#171916] mt-1">
                {selected.event_id}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="font-mono text-xs uppercase tracking-[0.14em] text-[#4A5638] hover:text-[#2F3A24] font-semibold"
            >
              Close
            </button>
          </div>
          <pre className="font-mono text-[13px] leading-relaxed bg-[#F3F1E9] border border-[#171916]/15 p-5 overflow-x-auto text-[#171916]">
            {JSON.stringify(selected, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};
