import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

interface IntroOverlayProps {
  forceShow?: boolean;
  onComplete?: () => void;
}

export const INTRO_STORAGE_KEY = 'veto_intro_seen';

export const IntroOverlay: React.FC<IntroOverlayProps> = ({ forceShow = false, onComplete }) => {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState<boolean>(() => {
    if (prefersReduced) return false;
    if (forceShow) return true;
    try {
      return sessionStorage.getItem(INTRO_STORAGE_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (forceShow && !prefersReduced) {
      setExiting(false);
      setVisible(true);
    }
  }, [forceShow, prefersReduced]);

  useEffect(() => {
    if (!visible) return;
    const exitTimer = setTimeout(() => {
      setExiting(true);
    }, 1800);
    const doneTimer = setTimeout(() => {
      try {
        sessionStorage.setItem(INTRO_STORAGE_KEY, '1');
      } catch {
        // ignore storage restrictions
      }
      setVisible(false);
      setExiting(false);
      onComplete?.();
    }, 2450);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [visible, onComplete]);

  const handleSkip = () => {
    try {
      sessionStorage.setItem(INTRO_STORAGE_KEY, '1');
    } catch {
      // ignore storage restrictions
    }
    setExiting(true);
    setTimeout(() => {
      setVisible(false);
      setExiting(false);
      onComplete?.();
    }, 350);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="veto-intro-overlay"
          initial={{ y: '0%' }}
          animate={{ y: exiting ? '-100%' : '0%' }}
          exit={{ y: '-100%' }}
          transition={{ duration: 0.65, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[100] bg-[#2F3A24] text-[#F3F1E9] flex flex-col items-center justify-center overflow-hidden"
          role="dialog"
          aria-label="VETO Introduction"
        >
          {/* Subtle architectural grid lines fading in */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.14 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(243,241,233,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(243,241,233,0.45) 1px, transparent 1px)',
              backgroundSize: '88px 88px',
            }}
          />

          {/* Skip Button */}
          <button
            type="button"
            onClick={handleSkip}
            className="absolute top-6 right-6 z-10 px-4 py-2 border border-[#F3F1E9]/35 font-mono text-xs uppercase tracking-[0.16em] text-[#F3F1E9]/85 hover:bg-[#F3F1E9] hover:text-[#2F3A24] transition-colors"
          >
            Skip
          </button>

          {/* Center Architectural Reveal */}
          <div className="relative z-10 w-full max-w-3xl px-8 flex flex-col items-center text-center">
            {/* VETO Serif Wordmark masked upward reveal */}
            <div className="overflow-hidden pb-3">
              <motion.h1
                initial={{ y: '110%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.65, delay: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="font-serif text-[72px] sm:text-[96px] leading-none tracking-[0.04em] text-[#F3F1E9] font-normal"
              >
                VETO
              </motion.h1>
            </div>

            {/* 1px Ivory horizontal line draw */}
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.6, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="h-[1px] w-full max-w-lg bg-[#F3F1E9]/70 origin-center my-4"
            />

            {/* Subtitle */}
            <div className="overflow-hidden pt-1">
              <motion.p
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.55, delay: 1.0, ease: [0.22, 1, 0.36, 1] }}
                className="font-mono text-xs sm:text-[13px] uppercase tracking-[0.26em] text-[#E4E7DC]"
              >
                Where AI intent meets the boundary of action
              </motion.p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
