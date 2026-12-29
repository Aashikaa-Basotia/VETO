import React, { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export interface NavItem {
  label: string;
  path: string;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Overview', path: '/' },
  { label: 'Decisions', path: '/decisions' },
  { label: 'Approvals', path: '/approvals' },
  { label: 'Cross-Service', path: '/security/cross-service' },
  { label: 'Emails', path: '/emails' },
  { label: 'Evaluation', path: '/evaluation' },
  { label: 'Benchmarks', path: '/benchmarks' },
  { label: 'Audit', path: '/audit' },
];

interface TopNavProps {
  gatewayOnline: boolean;
  pendingApprovals: number;
}

export const TopNav: React.FC<TopNavProps> = ({ gatewayOnline, pendingApprovals }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-[#F3F1E9]/95 backdrop-blur-sm border-b border-[#171916]/15">
      <div className="max-w-[1400px] mx-auto px-6 md:px-10 h-[72px] flex items-center justify-between gap-6">
        {/* Left: Brand + Live Status Dot */}
        <div className="flex items-center gap-5 shrink-0">
          <Link
            to="/"
            className="font-serif text-[30px] leading-none tracking-[-0.02em] text-[#171916] hover:text-[#2F3A24] transition-colors"
          >
            VETO
          </Link>
          <span className="hidden sm:inline-block h-5 w-[1px] bg-[#171916]/20" />
          <div className="hidden sm:flex items-center gap-2">
            <span
              className={`inline-block w-2.5 h-2.5 rounded-full ${
                gatewayOnline ? 'bg-[#4A5638] animate-pulse' : 'bg-[#A64B3C]'
              }`}
            />
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#2F3A24]">
              {gatewayOnline ? 'Gateway Live' : 'Offline'}
            </span>
          </div>
        </div>

        {/* Center: Desktop Horizontal Nav Links */}
        <nav
          className="hidden xl:flex items-center gap-6"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className="relative py-2 text-[15px] font-medium whitespace-nowrap"
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`transition-colors ${
                      isActive ? 'text-[#2F3A24] font-semibold' : 'text-[#171916]/75 hover:text-[#4A5638]'
                    }`}
                  >
                    {item.label}
                  </span>
                  {isActive && (
                    <motion.span
                      layoutId="topnav-active-underline"
                      className="absolute left-0 right-0 -bottom-[2px] h-[2px] bg-[#4A5638]"
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Right: Pending Approvals Badge / Quick Status + Mobile Menu Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          {pendingApprovals > 0 ? (
            <Link
              to="/approvals"
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#E4E7DC] border border-[#4A5638]/40 text-[#2F3A24] text-sm font-semibold hover:bg-[#4A5638] hover:text-[#F3F1E9] transition-colors"
            >
              <span className="inline-block w-2 h-2 rounded-full bg-[#B5A17B]" />
              {pendingApprovals} Pending
            </Link>
          ) : (
            <Link
              to="/audit"
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#E4E7DC] border border-[#4A5638]/25 text-[#2F3A24] font-mono text-xs uppercase tracking-[0.12em] font-semibold hover:bg-[#4A5638] hover:text-[#F3F1E9] transition-colors"
            >
              Enforcing
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="xl:hidden p-2 border border-[#171916]/20 text-[#171916] hover:bg-[#E4E7DC] transition-colors"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Full-Width Top-Down Mobile / Tablet Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="xl:hidden overflow-hidden bg-[#F3F1E9] border-t border-[#171916]/15"
          >
            <nav className="max-w-[1400px] mx-auto px-6 py-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-4 py-3 text-[15px] font-medium border transition-colors ${
                      isActive
                        ? 'bg-[#2F3A24] text-[#F3F1E9] border-[#2F3A24]'
                        : 'border-[#171916]/15 text-[#171916] hover:bg-[#E4E7DC]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
