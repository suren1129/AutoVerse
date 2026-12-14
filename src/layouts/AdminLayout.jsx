import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Building2,
  CarFront,
  History,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  PlusCircle,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { ROUTES } from '@/constants/navigation';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/utils/cn';

const ADMIN_NAV_LINKS = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Vehicles', to: '/admin/vehicles', icon: CarFront, end: true },
  { label: 'Add Vehicle', to: '/admin/vehicles/new', icon: PlusCircle },
  { label: 'Manufacturers', to: '/admin/manufacturers', icon: Building2 },
  { label: 'Users', to: '/admin/users', icon: Users },
  { label: 'Email Center', to: '/admin/emails', icon: Mail, end: true },
  { label: 'Email History', to: '/admin/emails/history', icon: History },
  { label: 'Activity Logs', to: '/admin/activity', icon: Activity },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const adminName =
    user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Administrator';

  const handleSignOut = async () => {
    await signOut();
    navigate(ROUTES.HOME);
  };

  const sidebarContent = (onItemClick = null) => (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5 border-b border-[var(--av-border-subtle)]">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-sm)] bg-[var(--av-accent-blue-soft)] border border-[var(--av-border-accent)] text-[var(--av-accent-ice)]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-sm font-semibold tracking-[0.04em] uppercase text-white">
              Auto<span className="text-[var(--av-accent-blue-bright)]">Verse</span> Admin
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
              Operations Console
            </p>
          </div>
        </div>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {ADMIN_NAV_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onItemClick || undefined}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-[var(--av-radius-sm)] text-xs font-medium transition-colors',
                  isActive
                    ? 'bg-[var(--av-accent-blue-soft)] text-white border border-[var(--av-border-accent)]'
                    : 'text-[var(--av-text-secondary)] hover:text-white hover:bg-white/[0.04] border border-transparent'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0 text-[var(--av-accent-blue-bright)]" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[var(--av-border-subtle)] space-y-1.5">
        <Link
          to={ROUTES.CARS}
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-[var(--av-radius-sm)] text-xs font-medium text-[var(--av-text-secondary)] hover:text-white hover:bg-white/[0.04] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Return to AutoVerse</span>
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-2.5 px-3 py-2.5 rounded-[var(--av-radius-sm)] text-xs font-medium text-[var(--av-text-secondary)] hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer text-left"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-svh flex bg-[var(--av-bg-void)] text-[var(--av-text-primary)]">
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] sticky top-0 h-svh">
        {sidebarContent()}
      </aside>

      {/* Mobile sidebar drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation"
        >
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative h-full w-72 bg-[var(--av-bg-charcoal)] border-r border-[var(--av-border-default)]">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close admin sidebar"
              className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] text-[var(--av-text-secondary)] hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            {sidebarContent(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main workspace column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--av-border-subtle)] bg-[#06070A]/90 backdrop-blur-xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin navigation"
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-[var(--av-radius-sm)] border border-[var(--av-border-default)] text-[var(--av-text-secondary)] hover:text-white"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
              AutoVerse · Administrative Workspace
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)] px-3 py-1.5 text-xs">
              <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
              <span className="text-[var(--av-text-primary)] font-medium truncate max-w-44">
                {adminName}
              </span>
              <span className="font-mono text-[10px] uppercase text-[var(--av-accent-ice)]">
                ADMIN
              </span>
            </div>
            <Link
              to={ROUTES.CARS}
              className="inline-flex h-8 items-center gap-1.5 rounded-[var(--av-radius-sm)] border border-[var(--av-border-default)] px-3 text-xs text-[var(--av-text-secondary)] hover:text-white transition-colors"
            >
              <span>Public Site</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          <ErrorBoundary resetKey={pathname} variant="route">
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
