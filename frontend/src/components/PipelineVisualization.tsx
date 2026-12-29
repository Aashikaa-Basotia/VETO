import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface PipelineStage {
  id: string;
  num: string;
  name: string;
  short: string;
  detail: string;
  decision: string;
}

const STAGES: PipelineStage[] = [
  {
    id: 'provenance',
    num: '01',
    name: 'Provenance',
    short: 'HMAC-SHA256',
    detail:
      'Verifies cryptographic signature over operation, canonical arguments, and request_id from the trusted MCP transport.',
    decision: 'BLOCK if tampered / missing',
  },
  {
    id: 'replay',
    num: '02',
    name: 'Replay',
    short: 'Nonce PK',
    detail:
      'Atomically consumes request_id in SQLite for state-changing operations to reject duplicate or replayed tool calls.',
    decision: 'BLOCK on collision',
  },
  {
    id: 'capability',
    num: '03',
    name: 'Capability',
    short: 'Allowlist',
    detail:
      'Checks explicit per-agent capability allowlist with strict fail-closed defaults for unknown operations.',
    decision: 'BLOCK if unauthorized',
  },
  {
    id: 'destination',
    num: '04',
    name: 'Destination',
    short: '1:1 Binding',
    detail:
      'Enforces strict capability-to-destination mapping so Gmail tools cannot target Calendar or arbitrary endpoints.',
    decision: 'BLOCK on mismatch',
  },
  {
    id: 'risk',
    num: '05',
    name: 'Risk',
    short: 'Static Tier',
    detail:
      'Classifies operation into LOW, MEDIUM, or HIGH risk tiers. Unknown operations fail closed to HIGH.',
    decision: 'BLOCK if HIGH',
  },
  {
    id: 'context',
    num: '06',
    name: 'Context & Taint',
    short: 'Session Guard',
    detail:
      'Validates environment/mode and checks per-session taint state from untrusted external reads before executing sinks.',
    decision: 'BLOCK tainted sinks',
  },
  {
    id: 'approval',
    num: '07',
    name: 'Approval',
    short: 'SHA-256 Bind',
    detail:
      'Pauses state-changing requests until a human approves the exact argument hash via the VETO dashboard.',
    decision: 'REQUIRE_APPROVAL',
  },
  {
    id: 'adapter',
    num: '08',
    name: 'Adapter',
    short: 'Isolated I/O',
    detail:
      'Forwards validated requests to Gmail, Calendar, or controlled downstream services with OAuth tokens isolated from logs.',
    decision: 'ALLOW & Execute',
  },
];

export const PipelineVisualization: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>('context');
  const activeStage = STAGES.find((s) => s.id === selectedId) || STAGES[0];

  return (
    <div className="bg-[#2F3A24] text-[#F3F1E9] border border-[#2F3A24]">
      {/* Band Header */}
      <div className="px-6 md:px-10 py-6 border-b border-[#F3F1E9]/18 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#B5A17B]">
            02 / Deterministic Enforcement Pipeline
          </div>
          <h2 className="font-serif text-3xl md:text-4xl font-normal tracking-[-0.01em] mt-1.5">
            Eight sequential boundaries before action
          </h2>
        </div>
        <div className="font-mono text-xs uppercase tracking-[0.14em] text-[#E4E7DC]/75">
          Select a stage to inspect
        </div>
      </div>

      {/* Crisp 1px SVG Connector + Node Rail */}
      <div className="px-6 md:px-10 py-9 overflow-x-auto">
        <div className="min-w-[880px]">
          <svg
            viewBox="0 0 980 132"
            className="w-full h-auto block"
            role="img"
            aria-label="VETO 8-stage deterministic security pipeline diagram"
          >
            <line
              x1="60"
              y1="56"
              x2="920"
              y2="56"
              stroke="rgba(243,241,233,0.28)"
              strokeWidth="1"
            />
            <line
              x1="60"
              y1="56"
              x2="920"
              y2="56"
              stroke="#B5A17B"
              strokeWidth="1.5"
              strokeDasharray="6 6"
              className="animate-signal-flow"
            />

            {STAGES.map((stage, idx) => {
              const cx = 60 + idx * 122.85;
              const isSelected = stage.id === selectedId;
              const isLast = idx === STAGES.length - 1;
              return (
                <g
                  key={stage.id}
                  onClick={() => setSelectedId(stage.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <line
                    x1={cx}
                    y1="82"
                    x2={cx}
                    y2="98"
                    stroke={isSelected ? '#B5A17B' : 'rgba(243,241,233,0.3)'}
                    strokeWidth="1"
                  />
                  <rect
                    x={cx - 53}
                    y="28"
                    width="106"
                    height="56"
                    fill={isSelected ? '#F3F1E9' : '#2F3A24'}
                    stroke={
                      isSelected
                        ? '#F3F1E9'
                        : isLast
                        ? '#B5A17B'
                        : 'rgba(243,241,233,0.45)'
                    }
                    strokeWidth={isSelected ? '1.5' : '1'}
                  />
                  <text
                    x={cx}
                    y="49"
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10.5"
                    fontWeight="600"
                    fill={isSelected ? '#4A5638' : '#B5A17B'}
                    letterSpacing="1.2"
                  >
                    {stage.num}
                  </text>
                  <text
                    x={cx}
                    y="69"
                    textAnchor="middle"
                    fontFamily="Manrope, sans-serif"
                    fontSize="11.5"
                    fontWeight={isSelected ? '700' : '500'}
                    fill={isSelected ? '#171916' : '#F3F1E9'}
                  >
                    {stage.name}
                  </text>
                  <text
                    x={cx}
                    y="116"
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fill={isSelected ? '#F3F1E9' : '#E4E7DC'}
                    opacity={isSelected ? '1' : '0.7'}
                  >
                    {stage.short}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Selected Node Readout */}
      <motion.div
        key={activeStage.id}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="px-6 md:px-10 py-6 border-t border-[#F3F1E9]/18 grid grid-cols-1 md:grid-cols-12 gap-5 items-center"
      >
        <div className="md:col-span-3">
          <div className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#B5A17B]">
            Layer {activeStage.num}
          </div>
          <div className="font-serif text-3xl text-[#F3F1E9] mt-1">
            {activeStage.name}
          </div>
        </div>
        <div className="md:col-span-6 text-[15px] leading-relaxed text-[#E4E7DC]">
          {activeStage.detail}
        </div>
        <div className="md:col-span-3 md:text-right">
          <span className="inline-block border border-[#B5A17B]/70 bg-[#4A5638]/50 px-4 py-1.5 font-mono text-xs uppercase tracking-[0.1em] text-[#F3F1E9]">
            {activeStage.decision}
          </span>
        </div>
      </motion.div>
    </div>
  );
};
