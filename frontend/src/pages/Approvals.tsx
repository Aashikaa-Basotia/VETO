import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { getApprovals, approveRequest, rejectRequest } from '../services/api';
import type { ApprovalRequest } from '../types';

const statusPill = (status: ApprovalRequest['status']) => {
  if (status === 'APPROVED') return 'text-[#2F3A24] border-[#4A5638] bg-[#E4E7DC]';
  if (status === 'REJECTED') return 'text-[#A64B3C] border-[#A64B3C] bg-[#A64B3C]/10';
  return 'text-[#655436] border-[#B5A17B] bg-[#B5A17B]/20';
};

export const Approvals: React.FC = () => {
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);

  const load = () => {
    setRefreshing(true);
    getApprovals()
      .then((data) => {
        setApprovals(data);
        setError(null);
      })
      .catch((err) => setError(err.message || 'Failed to load approvals.'))
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(() => {
    load();
  }, []);

  const handleAction = async (id: string, action: 'approve' | 'reject') => {
    if (action === 'reject' && !window.confirm('Reject this request? Execution will remain blocked.')) {
      return;
    }
    setProcessingId(id);
    setNotice(null);
    try {
      if (action === 'approve') {
        await approveRequest(id);
        setNotice({ text: `Approved ${id}. Hash-bound retry is now authorized.`, type: 'ok' });
      } else {
        await rejectRequest(id);
        setNotice({ text: `Rejected ${id}. Operation remains blocked.`, type: 'ok' });
      }
      load();
    } catch (err: any) {
      setNotice({
        text: err.response?.data?.detail || err.message || 'Action failed.',
        type: 'err',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const pending = approvals.filter((a) => a.status === 'PENDING').length;

  return (
    <div className="space-y-8">
      <header className="border-b border-[#171916]/15 pb-7 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className="section-label mb-2">06 / Human-in-the-Loop</div>
          <h1 className="font-serif text-4xl md:text-5xl font-normal text-[#171916] tracking-[-0.02em]">
            Approval queue
          </h1>
          <p className="mt-2 text-base text-[#171916]/80">
            Every approval is cryptographically bound to the SHA-256 hash of exact tool arguments.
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

      <div className="grid grid-cols-3 border border-[#171916]/15 bg-[#EAE6DC]/55">
        <div className="p-6">
          <div className="section-label">Pending</div>
          <div className="font-serif text-5xl text-[#655436] mt-2">{pending}</div>
        </div>
        <div className="p-6 border-l border-[#171916]/15">
          <div className="section-label">Approved</div>
          <div className="font-serif text-5xl text-[#2F3A24] mt-2">
            {approvals.filter((a) => a.status === 'APPROVED').length}
          </div>
        </div>
        <div className="p-6 border-l border-[#171916]/15">
          <div className="section-label">Rejected</div>
          <div className="font-serif text-5xl text-[#A64B3C] mt-2">
            {approvals.filter((a) => a.status === 'REJECTED').length}
          </div>
        </div>
      </div>

      {notice && (
        <div
          className={`border px-5 py-3.5 text-[15px] ${
            notice.type === 'ok'
              ? 'border-[#4A5638] bg-[#E4E7DC] text-[#2F3A24]'
              : 'border-[#A64B3C] bg-[#A64B3C]/10 text-[#A64B3C]'
          }`}
        >
          {notice.text}
        </div>
      )}
      {error && (
        <div className="border border-[#A64B3C] bg-[#A64B3C]/10 px-5 py-3.5 text-[15px] text-[#A64B3C]">
          {error}
        </div>
      )}

      <div className="overflow-x-auto border border-[#171916]/15">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#EAE6DC]/80 border-b border-[#171916]/15">
              <th className="py-3.5 px-5 section-label">Approval ID</th>
              <th className="py-3.5 px-5 section-label">Operation</th>
              <th className="py-3.5 px-5 section-label">Request Hash (SHA-256)</th>
              <th className="py-3.5 px-5 section-label">Status</th>
              <th className="py-3.5 px-5 section-label text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#171916]/12 text-[14.5px]">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[#4A4C46] text-base">
                  Loading approval queue…
                </td>
              </tr>
            ) : approvals.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[#4A4C46] text-base">
                  No approval requests recorded.
                </td>
              </tr>
            ) : (
              approvals.map((req) => (
                <tr key={req.approval_id} className="hover:bg-[#E4E7DC]/55 transition-colors">
                  <td className="py-4 px-5 font-mono text-[13.5px] font-medium text-[#171916]">
                    {req.approval_id}
                  </td>
                  <td className="py-4 px-5 font-mono text-[13.5px] text-[#171916]">
                    {req.operation}
                  </td>
                  <td className="py-4 px-5 font-mono text-[13px] text-[#4A4C46] max-w-[300px] truncate">
                    {req.request_hash}
                  </td>
                  <td className="py-4 px-5">
                    <span
                      className={`inline-block border px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-[0.08em] ${statusPill(
                        req.status
                      )}`}
                    >
                      {req.status}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-right whitespace-nowrap">
                    {req.status === 'PENDING' ? (
                      <div className="inline-flex gap-2.5">
                        <button
                          type="button"
                          disabled={processingId === req.approval_id}
                          onClick={() => handleAction(req.approval_id, 'approve')}
                          className="px-4 py-2 bg-[#4A5638] text-[#F3F1E9] text-sm font-semibold hover:bg-[#2F3A24] transition-colors disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={processingId === req.approval_id}
                          onClick={() => handleAction(req.approval_id, 'reject')}
                          className="px-4 py-2 border border-[#A64B3C] text-[#A64B3C] text-sm font-semibold hover:bg-[#A64B3C] hover:text-[#F3F1E9] transition-colors disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="font-mono text-[13px] text-[#4A4C46]">Resolved</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
