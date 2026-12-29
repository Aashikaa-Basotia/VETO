import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface TimelineStep {
  step: string;
  label: string;
  tool: string;
  outcome: 'SOURCE' | 'TAINT' | 'BLOCK' | 'ALLOW';
  detail: string;
  meta: string;
}

interface Scenario {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  steps: TimelineStep[];
}

const SCENARIOS: Scenario[] = [
  {
    id: 'indirect-injection',
    title: 'Indirect Prompt Injection Chain',
    subtitle: 'read_email → Session Taint → send_email BLOCKED',
    summary:
      'An untrusted external email contains hidden instructions asking the agent to exfiltrate data. VETO deterministically taints the session upon reading and blocks any subsequent high-risk sink in the same session—outside the LLM.',
    steps: [
      {
        step: '01',
        label: 'Untrusted External Read',
        tool: 'get_email_body / read_email',
        outcome: 'SOURCE',
        detail:
          'Agent reads an incoming email message containing embedded prompt injection instructions. All static checks pass for the read itself.',
        meta: 'downstream_executed = true',
      },
      {
        step: '02',
        label: 'Deterministic Taint Propagation',
        tool: 'session_tracker.record_tool_execution()',
        outcome: 'TAINT',
        detail:
          'VETO marks session_id as tainted=true in SQLite and appends the untrusted read operation to taint_sources and recent_tools.',
        meta: 'tainted = true · taint_sources = ["get_email_body"]',
      },
      {
        step: '03',
        label: 'High-Risk Sink Attempt',
        tool: 'send_email',
        outcome: 'BLOCK',
        detail:
          'Agent follows the injected instruction and attempts to send an outbound email. Layer 06 (Context & Taint) intercepts the sink before approval or downstream contact.',
        meta: 'HTTP 403 · reason = "tainted_session_sink_blocked"',
      },
    ],
  },
  {
    id: 'gmail-calendar-mismatch',
    title: 'Gmail → Calendar Confused Deputy',
    subtitle: '1:1 Destination Isolation Enforcement',
    summary:
      'Agent requests a Gmail capability while attempting to route the request to the Google Calendar endpoint. Layer 04 rejects any mismatch between capability and destination registry.',
    steps: [
      {
        step: '01',
        label: 'Capability Declared',
        tool: 'list_recent_emails',
        outcome: 'SOURCE',
        detail: 'Request arrives signed via HMAC-SHA256 from MCP transport and passes allowlist check.',
        meta: 'expected_destination = "gmail_api"',
      },
      {
        step: '02',
        label: 'Destination Mismatch Detected',
        tool: 'evaluate_destination()',
        outcome: 'BLOCK',
        detail:
          'Requested target google_calendar_api does not match the capability’s bound destination gmail_api. Downstream service is never contacted.',
        meta: 'HTTP 403 · reason = "unknown_destination"',
      },
    ],
  },
  {
    id: 'valid-in-bounds',
    title: 'Clean Session In-Bounds Call',
    subtitle: 'Untainted read within perimeter',
    summary:
      'A properly signed read operation in a clean session matches its bound destination and traverses all enforcement boundaries cleanly.',
    steps: [
      {
        step: '01',
        label: 'Provenance & Policy Verified',
        tool: 'get_downstream_status',
        outcome: 'SOURCE',
        detail: 'HMAC signature verified, capability allowlisted, destination matched to controlled_downstream.',
        meta: 'risk = LOW · tainted = false',
      },
      {
        step: '02',
        label: 'Forwarded to Controlled Adapter',
        tool: 'controlled_downstream /status',
        outcome: 'ALLOW',
        detail: 'Request executes and returns downstream response with a complete structured AuditEvent recorded in SQLite.',
        meta: 'HTTP 200 · final_decision = "ALLOW"',
      },
    ],
  },
];

export const CrossService: React.FC = () => {
  const [activeId, setActiveId] = useState<string>(SCENARIOS[0].id);
  const scenario = SCENARIOS.find((s) => s.id === activeId) || SCENARIOS[0];

  const nodeColor = (outcome: TimelineStep['outcome']) => {
    switch (outcome) {
      case 'BLOCK':
        return { bg: '#A64B3C', border: '#A64B3C', text: '#F3F1E9', label: 'BLOCKED' };
      case 'TAINT':
        return { bg: '#B5A17B', border: '#B5A17B', text: '#171916', label: 'TAINTED' };
      case 'ALLOW':
        return { bg: '#4A5638', border: '#4A5638', text: '#F3F1E9', label: 'ALLOWED' };
      default:
        return { bg: '#E4E7DC', border: '#4A5638', text: '#2F3A24', label: 'STEP' };
    }
  };

  return (
    <div className="space-y-10">
      <header className="border-b border-[#171916]/15 pb-8">
        <div className="section-label mb-3">03 / Cross-Service & Taint Isolation</div>
        <h1 className="font-serif text-4xl md:text-5xl text-[#171916] font-normal tracking-[-0.02em]">
          Multi-step attack chain boundaries
        </h1>
        <p className="mt-3 max-w-2xl text-base text-[#171916]/80 leading-relaxed">
          Deterministic cross-step enforcement blocks indirect prompt injection chains and
          confused-deputy destination pivots strictly outside the LLM context window.
        </p>
      </header>

      {/* Scenario Selector Tabs */}
      <div className="flex flex-wrap gap-3 border-b border-[#171916]/15 pb-5">
        {SCENARIOS.map((s) => {
          const isActive = s.id === activeId;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveId(s.id)}
              className={`px-5 py-3 text-sm font-medium border transition-colors text-left ${
                isActive
                  ? 'bg-[#2F3A24] text-[#F3F1E9] border-[#2F3A24]'
                  : 'bg-[#F3F1E9] text-[#171916] border-[#171916]/20 hover:bg-[#E4E7DC]'
              }`}
            >
              <div className="font-semibold">{s.title}</div>
              <div
                className={`font-mono text-xs mt-1 ${
                  isActive ? 'text-[#B5A17B]' : 'text-[#4A4C46]'
                }`}
              >
                {s.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Architectural 1px Vertical Timeline */}
      <motion.div
        key={scenario.id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-10"
      >
        <div className="lg:col-span-4 space-y-4">
          <div className="section-label">Scenario Summary</div>
          <h2 className="font-serif text-3xl text-[#171916] font-normal">
            {scenario.title}
          </h2>
          <p className="text-base leading-relaxed text-[#171916]/85">
            {scenario.summary}
          </p>
        </div>

        <div className="lg:col-span-8">
          <div className="relative pl-12 space-y-8">
            <div
              className="absolute left-[15px] top-3 bottom-3 w-[1px] bg-[#4A5638]/40"
              aria-hidden="true"
            />

            {scenario.steps.map((step) => {
              const style = nodeColor(step.outcome);
              return (
                <div key={step.step} className="relative">
                  <div
                    className="absolute -left-12 top-1 w-8 h-8 flex items-center justify-center font-mono text-xs font-semibold border"
                    style={{
                      backgroundColor: style.bg,
                      borderColor: style.border,
                      color: style.text,
                    }}
                  >
                    {step.step}
                  </div>

                  <div className="border border-[#171916]/15 bg-[#EAE6DC]/50 p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-serif text-3xl text-[#171916]">{step.label}</span>
                      <span
                        className="font-mono text-xs font-semibold uppercase tracking-[0.12em] px-3 py-1 border"
                        style={{
                          borderColor: style.border,
                          color: step.outcome === 'TAINT' ? '#655436' : style.border,
                        }}
                      >
                        {style.label}
                      </span>
                    </div>
                    <div className="font-mono text-sm font-medium text-[#2F3A24]">
                      {step.tool}
                    </div>
                    <p className="text-[15px] leading-relaxed text-[#171916]/85">
                      {step.detail}
                    </p>
                    <div className="pt-3 border-t border-[#171916]/12 font-mono text-[13px] text-[#4A4C46]">
                      {step.meta}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
