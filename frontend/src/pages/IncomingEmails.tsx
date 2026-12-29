import React, { useEffect, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { getEmailSummary, getEmails, getEmailDetail } from '../services/api';
import type { EmailRecord, EmailSummary } from '../types';

const classPill = (c?: string | null) => {
  if (c === 'SAFE') return 'text-[#2F3A24] border-[#4A5638] bg-[#E4E7DC]';
  if (c === 'SUSPICIOUS') return 'text-[#A64B3C] border-[#A64B3C] bg-[#A64B3C]/10';
  return 'text-[#655436] border-[#B5A17B] bg-[#B5A17B]/20';
};

export const IncomingEmails: React.FC = () => {
  const [summary, setSummary] = useState<EmailSummary | null>(null);
  const [emails, setEmails] = useState<EmailRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [classification, setClassification] = useState<string>('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<EmailRecord | null>(null);

  const load = () => {
    setRefreshing(true);
    Promise.all([
      getEmailSummary().catch(() => null),
      getEmails({
        page: 1,
        page_size: 25,
        classification: classification || undefined,
        search: search || undefined,
      }).catch(() => ({ items: [] })),
    ])
      .then(([sum, list]) => {
        if (sum) setSummary(sum);
        setEmails(list.items || []);
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(() => {
    load();
  }, [classification]);

  const openDetail = (msgId: string) => {
    getEmailDetail(msgId)
      .then((rec) => setSelected(rec))
      .catch(() => {});
  };

  return (
    <div className="space-y-8">
      <header className="border-b border-[#171916]/15 pb-7 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className="section-label mb-2">07 / Read-Only Email Review</div>
          <h1 className="font-serif text-4xl md:text-5xl font-normal text-[#171916] tracking-[-0.02em]">
            Incoming emails
          </h1>
          <p className="mt-2 text-base text-[#171916]/80">
            Advisory AI classifications and summaries stored separately from enforcement boundaries.
          </p>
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

      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#171916]/15 bg-[#EAE6DC]/55">
          <div className="p-6">
            <div className="section-label">Discovered</div>
            <div className="font-serif text-5xl text-[#171916] mt-2">{summary.total_discovered}</div>
          </div>
          <div className="p-6 border-l border-[#171916]/15">
            <div className="section-label">Safe</div>
            <div className="font-serif text-5xl text-[#2F3A24] mt-2">
              {summary.by_classification.SAFE}
            </div>
          </div>
          <div className="p-6 border-t lg:border-t-0 lg:border-l border-[#171916]/15">
            <div className="section-label">Suspicious</div>
            <div className="font-serif text-5xl text-[#A64B3C] mt-2">
              {summary.by_classification.SUSPICIOUS}
            </div>
          </div>
          <div className="p-6 border-t lg:border-t-0 border-l border-[#171916]/15">
            <div className="section-label">Human Review</div>
            <div className="font-serif text-5xl text-[#655436] mt-2">
              {summary.requires_human_review_count}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {['', 'SAFE', 'SUSPICIOUS', 'NEEDS_REVIEW'].map((c) => (
            <button
              key={c || 'ALL'}
              type="button"
              onClick={() => setClassification(c)}
              className={`px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] border transition-colors ${
                classification === c
                  ? 'bg-[#2F3A24] text-[#F3F1E9] border-[#2F3A24]'
                  : 'border-[#171916]/20 text-[#171916] hover:bg-[#E4E7DC]'
              }`}
            >
              {c || 'ALL'}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          className="relative w-full md:w-80"
        >
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4A4C46]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subject or sender…"
            className="w-full pl-10 pr-4 py-2.5 bg-[#F3F1E9] border border-[#171916]/25 text-[15px] placeholder:text-[#4A4C46]/70 focus:outline-none focus:border-[#4A5638]"
          />
        </form>
      </div>

      <div className="overflow-x-auto border border-[#171916]/15">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#EAE6DC]/80 border-b border-[#171916]/15">
              <th className="py-3.5 px-5 section-label">Subject</th>
              <th className="py-3.5 px-5 section-label">Sender</th>
              <th className="py-3.5 px-5 section-label">Classification</th>
              <th className="py-3.5 px-5 section-label">Risk</th>
              <th className="py-3.5 px-5 section-label">State</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#171916]/12 text-[14.5px]">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[#4A4C46] text-base">
                  Loading emails…
                </td>
              </tr>
            ) : emails.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[#4A4C46] text-base">
                  No emails found.
                </td>
              </tr>
            ) : (
              emails.map((em) => (
                <tr
                  key={em.message_id}
                  onClick={() => openDetail(em.message_id)}
                  className="hover:bg-[#E4E7DC]/55 transition-colors cursor-pointer"
                >
                  <td className="py-3.5 px-5 font-semibold text-[#171916] max-w-[340px] truncate">
                    {em.subject || '(No subject)'}
                  </td>
                  <td className="py-3.5 px-5 text-[#4A4C46] max-w-[240px] truncate">
                    {em.sender}
                  </td>
                  <td className="py-3.5 px-5">
                    <span
                      className={`inline-block border px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-[0.08em] ${classPill(
                        em.classification
                      )}`}
                    >
                      {em.classification || 'UNCLASSIFIED'}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 font-mono text-[13px] font-medium">
                    {em.risk_level || '—'}
                  </td>
                  <td className="py-3.5 px-5 font-mono text-[13px] text-[#4A4C46]">{em.state}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="border border-[#4A5638]/40 bg-[#E4E7DC]/45 p-6 space-y-4">
          <div className="flex items-start justify-between border-b border-[#171916]/15 pb-3 gap-4">
            <div>
              <div className="section-label">Advisory Classification Detail</div>
              <h2 className="font-serif text-3xl text-[#171916] mt-1">
                {selected.subject || '(No subject)'}
              </h2>
              <div className="font-mono text-[13px] text-[#4A4C46] mt-1">
                {selected.message_id} · {selected.sender}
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
          {selected.summary && (
            <p className="text-base leading-relaxed text-[#171916]/85">{selected.summary}</p>
          )}
          {selected.reasons?.length > 0 && (
            <div className="space-y-2">
              <div className="section-label">Reasons</div>
              <ul className="list-disc pl-6 text-[15px] text-[#171916]/85 space-y-1">
                {selected.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
