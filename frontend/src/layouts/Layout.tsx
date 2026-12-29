import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, useScroll, useSpring } from 'framer-motion';
import { TopNav } from '../components/TopNav';
import { IntroOverlay } from '../components/IntroOverlay';
import { getDashboardSummary, getApprovals } from '../services/api';

export const Layout: React.FC = () => {
  const location = useLocation();
  const [gatewayOnline, setGatewayOnline] = useState(true);
  const [pendingApprovals, setPendingApprovals] = useState(0);
  const [replayIntro, setReplayIntro] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    let active = true;
    const poll = () => {
      getDashboardSummary()
        .then(() => {
          if (active) setGatewayOnline(true);
        })
        .catch(() => {
          if (active) setGatewayOnline(false);
        });
      getApprovals()
        .then((items) => {
          if (active) {
            setPendingApprovals(items.filter((a) => a.status === 'PENDING').length);
          }
        })
        .catch(() => {});
    };
    poll();
    const interval = setInterval(poll, 15000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F3F1E9] text-[#171916] relative flex flex-col">
        {/* Cinematic Entry Overlay */}
        <IntroOverlay forceShow={replayIntro} onComplete={() => setReplayIntro(false)} />

        {/* Subtle paper grain overlay */}
        <div className="paper-grain" aria-hidden="true" />

        {/* Thin olive scroll progress bar */}
        <motion.div
          style={{ scaleX }}
          className="fixed top-0 left-0 right-0 h-[2px] bg-[#4A5638] origin-left z-50"
          aria-hidden="true"
        />

        {/* Full-Width Top Navigation Bar */}
        <TopNav gatewayOnline={gatewayOnline} pendingApprovals={pendingApprovals} />

        {/* Spacious Centered Main Content */}
        <main className="flex-1 w-full max-w-[1400px] mx-auto px-6 md:px-10 py-8 md:py-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Architectural Footer with Replay Intro trigger */}
        <footer className="w-full border-t border-[#171916]/15 bg-[#EAE6DC]/60">
          <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-sm text-[#4A4C46]">
              <span className="font-serif text-xl text-[#171916]">VETO</span>
              <span>·</span>
              <span>Deterministic Runtime Security Gateway</span>
            </div>
            <button
              type="button"
              onClick={() => setReplayIntro(true)}
              className="font-mono text-xs uppercase tracking-[0.14em] text-[#4A5638] hover:text-[#2F3A24] border-b border-[#4A5638]/50 pb-0.5 transition-colors"
            >
              Replay Intro
            </button>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
};
