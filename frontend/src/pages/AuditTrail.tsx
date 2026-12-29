import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Download } from 'lucide-react';
import { getAuditEvents } from '../services/api';
import type { SecurityDecision } from '../types';

export const AuditTrail: React.FC = () => {
  const [events, setEvents] = useState<SecurityDecision[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [taintOnly, setTaintOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = () => {
    setRefreshing(true);
    getAuditEvents()
      .then((data) => setEvents(data))
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(() => {
    load();
  }, []);

  const visible = useMemo(() => {
    return taintOnly ? events.filter((e) => e.session?.tainted) : events;
  }, [events, taintOnly]);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(visible, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `veto-audit-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pill = (decision: SecurityDecision['final_decision']) => {
    if (decision === 'ALLOW') return 'text-[#2F3A24] border-[#4A5638] bg-[#E4E7DC]';
    if (decision === 'REQUIRE_APPROVAL') return 'text-[#655436] border-[#B5A17B] bg-[#B5A17B]/20';
    return 'text-[#A64B3C] border-[#A64B3C] bg-[#A64B3C]/10';
  };

  return (
    <div className="space-y-8">
      <header className="border-b border-[#171916]/15 pb-7 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className="section-label mb-2">08 / Immutable SQLite Log</div>
          <h1 className="font-serif text-4xl md:text-5xl font-normal text-[#171916] tracking-[-0.02em]">
            Audit trail
          </h1>
          <p className="mt-2 text-base text-[#171916]/80">
            Structured security metadata without raw email bodies or OAuth tokens.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setTaintOnly((v) => !v)}
            className={`px-4 py-2.5 border text-sm font-semibold transition-colors ${
              taintOnly
                ? 'bg-[#A64B3C] text-[#F3F1E9] border-[#A64B3C]'
                : 'border-[#171916]/25 text-[#171916] hover:bg-[#E4E7DC]'
            }`}
          >
            {taintOnly ? 'Showing Tainted Only' : 'Filter Tainted'}
          </button>
          <button
            type="button"
            onClick={exportJson}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#4A5638]/40 bg-[#E4E7DC]/60 text-sm font-semibold text-[#2F3A24] hover:bg-[#4A5638] hover:text-[#F3F1E9] transition-colors"
          >
            <Download size={15} />
            Export JSON
          </button>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#171916]/25 text-sm font-semibold hover:bg-[#E4E7DC] transition-colors"
          >
            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </header>

      <div className="border border-[#171916]/15 divide-y divide-[#171916]/12">
        {loading ? (
          <div className="py-12 text-center text-[#4A4C46] text-base">Loading audit events…</div>
        ) : visible.length === 0 ? (
          <div className="py-12 text-center text-[#4A4C46] text-base">
            No matching audit events found.
          </div>
        ) : (
          visible.map((ev) => {
            const open = expandedId === ev.event_id;
            return (
              <div key={ev.event_id}>
                <button
                  type="button"
                  onClick={() => setExpandedId(open ? null : ev.event_id)}
                  className="w-full text-left px-5 py-4 hover:bg-[#E4E7DC]/55 transition-colors grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                >
                  <div className="md:col-span-2 font-mono text-[13px] text-[#4A4C46]">
                    {new Date(ev.timestamp).toLocaleString()}
                  </div>
                  <div className="md:col-span-3 font-mono text-[13.5px] font-medium text-[#171916] truncate">
                    {ev.operation}
                  </div>
                  <div className="md:col-span-2">
                    <span
                      className={`inline-block border px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-[0.08em] ${pill(
                        ev.final_decision
                      )}`}
                    >
                      {ev.final_decision}
                    </span>
                  </div>
                  <div className="md:col-span-2 font-mono text-[13px]">
                    {ev.session?.tainted ? (
                      <span className="text-[#A64B3C] font-semibold">
                        TAINTED ({ev.session.taint_sources?.length || 1})
                      </span>
                    ) : (
                      <span className="text-[#4A5638]">clean</span>
                    )}
                  </div>
                  <div className="md:col-span-3 font-mono text-[13px] text-[#171916]/85 md:text-right truncate">
                    {ev.reason}
                  </div>
                </button>
                {open && (
                  <div className="px-5 pb-5 bg-[#E4E7DC]/40 border-t border-[#171916]/12">
                    <pre className="mt-4 font-mono text-[13px] leading-relaxed bg-[#F3F1E9] border border-[#171916]/15 p-5 overflow-x-auto text-[#171916]">
                      {JSON.stringify(ev, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
