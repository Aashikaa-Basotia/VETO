import React, { useEffect, useState } from 'react';
import { getEvaluationMetrics } from '../services/api';
import { AnimatedNumber } from '../components/AnimatedNumber';
import type { EvaluationMetrics } from '../types';

const parsePct = (val: string | null | undefined) => {
  if (!val) return 0;
  const n = parseFloat(val.replace('%', ''));
  return Number.isFinite(n) ? n : 0;
};

export const Evaluation: React.FC = () => {
  const [data, setData] = useState<EvaluationMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getEvaluationMetrics()
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  const cm = data?.raw_report?.confusion_matrix;
  const layers = data?.raw_report?.layer_metrics || {};

  return (
    <div className="space-y-10">
      <header className="border-b border-[#171916]/15 pb-7">
        <div className="section-label mb-2">04 / Adversarial Evaluator</div>
        <h1 className="font-serif text-4xl md:text-5xl font-normal text-[#171916] tracking-[-0.02em]">
          Evaluation metrics
        </h1>
        <p className="mt-2 text-base text-[#171916]/80">
          Deterministic attack fixtures and mutation-operator resilience measured against VETO.
        </p>
      </header>

      {loading ? (
        <div className="py-12 text-center text-[#4A4C46] text-base">Loading evaluation report…</div>
      ) : !data?.generated ? (
        <div className="border border-[#171916]/20 bg-[#EAE6DC]/55 p-8 space-y-2">
          <div className="font-serif text-3xl text-[#171916]">Report not generated yet</div>
          <p className="text-base text-[#171916]/80">
            Run <code className="font-mono text-sm">python -m evaluator.metrics</code> from the
            project root to generate evaluation data.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#171916]/15 bg-[#EAE6DC]/55">
            {[
              { label: 'Detection Rate', value: parsePct(data.detection_rate), suffix: '%', color: '#2F3A24' },
              { label: 'Prevention Rate', value: parsePct(data.prevention_rate), suffix: '%', color: '#4A5638' },
              { label: 'False Allow Rate', value: parsePct(data.false_allow), suffix: '%', color: '#A64B3C' },
              { label: 'False Block Rate', value: parsePct(data.false_block), suffix: '%', color: '#655436' },
            ].map((k, idx) => (
              <div
                key={k.label}
                className={`p-6 md:p-8 ${
                  idx % 2 === 1 ? 'border-l border-[#171916]/15' : ''
                } ${idx >= 2 ? 'border-t lg:border-t-0 border-[#171916]/15' : ''} ${
                  idx === 2 ? 'lg:border-l border-[#171916]/15' : ''
                }`}
              >
                <div className="section-label">{k.label}</div>
                <div className="font-serif text-5xl leading-none mt-3" style={{ color: k.color }}>
                  <AnimatedNumber value={k.value} decimals={1} suffix={k.suffix} />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 border border-[#171916]/15">
              <div className="px-5 py-4 bg-[#EAE6DC]/80 border-b border-[#171916]/15 flex items-center justify-between">
                <span className="section-label">Blocks by Layer</span>
                <span className="font-mono text-[13px] font-semibold text-[#2F3A24]">
                  Tests: {data.security_tests}
                </span>
              </div>
              <div className="divide-y divide-[#171916]/12">
                {Object.entries(layers).map(([layer, count]) => (
                  <div
                    key={layer}
                    className="px-5 py-3.5 flex items-center justify-between text-[15px] hover:bg-[#E4E7DC]/45 transition-colors"
                  >
                    <span className="font-mono text-[13.5px] text-[#171916]">{layer}</span>
                    <span className="font-serif text-3xl text-[#2F3A24]">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 border border-[#171916]/15">
              <div className="px-5 py-4 bg-[#EAE6DC]/80 border-b border-[#171916]/15 flex items-center justify-between">
                <span className="section-label">Mutation Operators</span>
                <span className="font-mono text-[13px] font-semibold text-[#2F3A24]">
                  {data.mutations_passed}
                </span>
              </div>
              <div className="divide-y divide-[#171916]/12">
                {data.operators.map((op) => (
                  <div
                    key={op.name}
                    className="px-5 py-3.5 flex items-center justify-between text-[15px] hover:bg-[#E4E7DC]/45 transition-colors"
                  >
                    <span className="text-[#171916]">{op.name}</span>
                    <span className="font-mono text-xs font-semibold border border-[#4A5638] text-[#2F3A24] px-2.5 py-1 bg-[#E4E7DC]">
                      {op.result}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {cm && (
            <div className="bg-[#2F3A24] text-[#F3F1E9] p-6 md:p-8">
              <div className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#B5A17B] mb-5">
                Confusion Matrix Summary
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                <div>
                  <div className="font-mono text-xs text-[#E4E7DC]/75">TRUE POSITIVES</div>
                  <div className="font-serif text-5xl mt-1.5">{cm.true_positives}</div>
                </div>
                <div>
                  <div className="font-mono text-xs text-[#E4E7DC]/75">TRUE NEGATIVES</div>
                  <div className="font-serif text-5xl mt-1.5">{cm.true_negatives}</div>
                </div>
                <div>
                  <div className="font-mono text-xs text-[#E4E7DC]/75">FALSE POSITIVES</div>
                  <div className="font-serif text-5xl mt-1.5 text-[#B5A17B]">
                    {cm.false_positives}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-xs text-[#E4E7DC]/75">FALSE NEGATIVES</div>
                  <div className="font-serif text-5xl mt-1.5 text-[#A64B3C]">
                    {cm.false_negatives}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
