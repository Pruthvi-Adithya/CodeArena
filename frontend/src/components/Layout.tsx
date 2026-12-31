import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Code2,
  Trophy,
  User,
  LogOut,
  Flame,
  Menu,
  X,
} from 'lucide-react';
import { Logo } from './Logo';
import { ModeBanner } from './ModeBanner';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/problems', label: 'Problems', icon: Code2 },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/profile', label: 'Profile', icon: User },
];

export const Layout: React.FC<{ children: React.ReactNode; fullWidth?: boolean }> = ({
  children,
  fullWidth = false,
}) => {
  const { user, profile, logout } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    notify('Signed out', 'info', 'Your session has been cleared.');
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0A0B0F] text-slate-100">
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#0A0B0F]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-4 lg:gap-6">
            <Link to={user ? '/dashboard' : '/'} className="shrink-0">
              <Logo size="sm" />
            </Link>

            <nav className="hidden items-center gap-0.5 md:flex lg:gap-1">
              {navItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium transition lg:px-3 ${
                      isActive
                        ? 'bg-white/[0.08] text-white shadow-inner shadow-white/[0.04]'
                        : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden xl:block">
              <ModeBanner compact />
            </div>

            {user ? (
              <>
                <div className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-orange-500/20 bg-orange-500/[0.07] px-2.5 py-1 text-xs font-medium text-orange-300 tabular-nums lg:inline-flex">
                  <Flame className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                  {profile?.streak ?? 0}d
                </div>

                <Link
                  to="/profile"
                  className="hidden shrink-0 items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 py-1 text-xs font-medium text-slate-200 transition hover:border-violet-500/40 sm:inline-flex"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-violet-600 text-[10px] font-bold text-white">
                    {user.displayName.charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden max-w-[110px] truncate lg:inline">{user.displayName}</span>
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="hidden shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/[0.06] hover:text-white md:inline-flex"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <div className="hidden items-center gap-2 md:flex">
                <Link
                  to="/auth"
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:text-white"
                >
                  Sign In
                </Link>
                <Link
                  to="/auth?mode=register"
                  className="rounded-lg bg-gradient-to-r from-sky-500 to-violet-600 px-3.5 py-1.5 text-sm font-medium text-white shadow-lg shadow-violet-600/20 transition hover:brightness-110"
                >
                  Get Started
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white md:hidden"
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-white/[0.07] bg-[#0D0F16] px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {navItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive ? 'bg-white/[0.08] text-white' : 'text-slate-400'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </NavLink>
              ))}
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void handleLogout();
                  }}
                  className="mt-1 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-300 hover:bg-rose-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              ) : (
                <Link
                  to="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="mt-1 rounded-lg bg-gradient-to-r from-sky-500 to-violet-600 px-3 py-2 text-center text-sm font-medium text-white"
                >
                  Sign In / Register
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main
        className={
          fullWidth
            ? 'flex-1'
            : 'mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:py-8'
        }
      >
        {children}
      </main>
    </div>
  );
};
