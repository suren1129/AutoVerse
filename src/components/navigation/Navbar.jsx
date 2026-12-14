import { useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Heart,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { BrandMark } from '@/components/common/BrandMark';
import { MobileDrawer } from '@/components/navigation/MobileDrawer';
import { PRIMARY_NAV_ITEMS, ROUTES } from '@/constants/navigation';
import { useScrollPosition } from '@/hooks/useScrollPosition';
import { useWishlist } from '@/hooks/useWishlist';
import { useCompare } from '@/hooks/useCompare';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/utils/cn';

const GUEST_SECTION_LINKS = [
  { label: 'Overview', hash: '#overview', icon: Compass },
  { label: 'Showroom', hash: '#showroom' },
  { label: 'Compare', hash: '#compare-preview' },
  { label: 'AI Advisor', hash: '#advisor-preview' },
  { label: 'Tools', hash: '#tools-preview' },
];

export function Navbar() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isScrolled = useScrollPosition(12);
  const navigate = useNavigate();
  const location = useLocation();
  const { wishlistCount } = useWishlist();
  const { compareCount } = useCompare();
  const { isAuthenticated, isAdmin, user, signOut } = useAuth();

  const authNavItems = useMemo(
    () => PRIMARY_NAV_ITEMS.filter((item) => item.path !== ROUTES.HOME),
    []
  );

  const firstName =
    user?.user_metadata?.full_name?.trim().split(/\s+/)[0] ||
    user?.email?.split('@')[0] ||
    'Account';
  const avatarInitial = firstName.charAt(0).toUpperCase();

  const handleSignOut = async () => {
    await signOut();
    navigate(ROUTES.HOME);
  };

  const handleGuestSectionClick = (e, hash) => {
    if (location.pathname === ROUTES.HOME) {
      e.preventDefault();
      const target = document.getElementById(hash.replace(/^#/, ''));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      window.history.replaceState(null, '', hash);
    }
  };

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-40 w-full transition-colors duration-200',
          isScrolled
            ? 'av-glass shadow-[0_8px_32px_-12px_rgba(0,0,0,0.85)]'
            : 'bg-[#06070A]/90 border-b border-[var(--av-border-subtle)] backdrop-blur-xl'
        )}
        style={{ height: 'var(--av-navbar-height)' }}
      >
        {/* Subtle illuminated top cockpit accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--av-accent-blue)]/55 to-transparent"
        />

        <Container className="flex h-full items-center justify-between gap-4">
          {/* Left: Brand + Market Status Pill */}
          <div className="flex items-center gap-3 shrink-0">
            <BrandMark />
            <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--av-accent-blue-bright)] shadow-[0_0_8px_rgba(59,130,246,0.9)]"
                aria-hidden="true"
              />
              <span>India · INR</span>
            </span>
          </div>

          {/* Center: Sleek Frosted Navigation Capsule */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center rounded-full border border-white/[0.08] bg-[#0B0D14]/85 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
          >
            {isAuthenticated
              ? authNavItems.map((item) => {
                  const isCompare = item.path === ROUTES.COMPARE;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.end}
                      className={({ isActive }) =>
                        cn(
                          'inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-medium tracking-[-0.01em] rounded-full transition-all',
                          isActive
                            ? 'bg-[var(--av-accent-blue-soft)] text-white border border-[var(--av-border-accent)] shadow-[0_0_16px_-4px_rgba(37,99,235,0.55)]'
                            : 'text-[var(--av-text-secondary)] hover:text-white hover:bg-white/[0.04] border border-transparent'
                        )
                      }
                    >
                      <span>{item.label}</span>
                      {isCompare && compareCount > 0 && (
                        <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--av-accent-blue)] px-1 font-mono text-[10px] text-white">
                          {compareCount}
                        </span>
                      )}
                    </NavLink>
                  );
                })
              : GUEST_SECTION_LINKS.map((item, idx) => {
                  const isActive =
                    location.pathname === ROUTES.HOME &&
                    ((!location.hash && idx === 0) || location.hash === item.hash);
                  return (
                    <Link
                      key={item.hash}
                      to={`${ROUTES.HOME}${item.hash}`}
                      onClick={(e) => handleGuestSectionClick(e, item.hash)}
                      className={cn(
                        'inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-medium tracking-[-0.01em] rounded-full transition-all',
                        isActive
                          ? 'bg-white/[0.08] text-white border border-white/[0.12]'
                          : 'text-[var(--av-text-secondary)] hover:text-white hover:bg-white/[0.04] border border-transparent'
                      )}
                    >
                      {item.icon && (
                        <item.icon
                          className="h-3.5 w-3.5 text-[var(--av-accent-blue-bright)]"
                          aria-hidden="true"
                        />
                      )}
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
          </nav>

          {/* Right: Access & Account Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {isAuthenticated ? (
              <div className="hidden sm:flex items-center gap-2">
                {isAdmin && (
                  <NavLink
                    to={ROUTES.ADMIN}
                    aria-label="Admin Workspace"
                    className={({ isActive }) =>
                      cn(
                        'inline-flex h-9 items-center gap-1.5 px-3 text-xs font-medium rounded-full border transition-colors',
                        isActive
                          ? 'border-[var(--av-border-accent)] bg-[var(--av-accent-blue-soft)] text-white'
                          : 'border-[var(--av-border-accent)]/60 bg-[var(--av-accent-blue-soft)]/35 text-[var(--av-accent-ice)] hover:text-white'
                      )
                    }
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Admin</span>
                  </NavLink>
                )}

                <NavLink
                  to={ROUTES.WISHLIST}
                  aria-label={`Wishlist (${wishlistCount} saved)`}
                  className={({ isActive }) =>
                    cn(
                      'relative inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors',
                      isActive
                        ? 'border-[var(--av-border-accent)] bg-[var(--av-accent-blue-soft)] text-white'
                        : 'border-white/[0.09] bg-white/[0.02] text-[var(--av-text-secondary)] hover:text-white hover:border-white/[0.18]'
                    )
                  }
                >
                  <Heart className="h-4 w-4" aria-hidden="true" />
                  {wishlistCount > 0 && (
                    <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--av-accent-violet)] px-1 font-mono text-[10px] font-medium text-white">
                      {wishlistCount}
                    </span>
                  )}
                </NavLink>

                <NavLink
                  to={ROUTES.PROFILE}
                  aria-label={`Account profile for ${firstName}`}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex h-9 items-center gap-2 pl-1.5 pr-3.5 text-xs font-medium rounded-full border transition-colors',
                      isActive
                        ? 'border-[var(--av-border-accent)] bg-[var(--av-accent-blue-soft)] text-white'
                        : 'border-white/[0.09] bg-white/[0.02] text-[var(--av-text-secondary)] hover:text-white hover:border-white/[0.18]'
                    )
                  }
                >
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--av-accent-blue)]/25 border border-[var(--av-border-accent)] font-mono text-[11px] font-semibold text-[var(--av-accent-ice)]">
                    {avatarInitial || <User className="h-3 w-3" aria-hidden="true" />}
                  </span>
                  <span className="max-w-28 truncate">{firstName}</span>
                </NavLink>

                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  title="Sign Out"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.09] bg-white/[0.02] text-[var(--av-text-secondary)] hover:text-white hover:border-white/[0.18] transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2.5">
                <Link
                  to={ROUTES.LOGIN}
                  className={cn(
                    'inline-flex h-9 items-center justify-center gap-1.5 px-3.5 text-xs font-medium rounded-full border transition-colors',
                    location.pathname === ROUTES.LOGIN
                      ? 'border-[var(--av-border-accent)] bg-[var(--av-accent-blue-soft)] text-white'
                      : 'border-white/[0.1] bg-white/[0.03] text-[var(--av-text-primary)] hover:border-white/[0.22] hover:bg-white/[0.06]'
                  )}
                >
                  <LogIn className="h-3.5 w-3.5 text-[var(--av-accent-ice)]" aria-hidden="true" />
                  <span>Sign In</span>
                </Link>
                <Link
                  to={ROUTES.REGISTER}
                  className="inline-flex h-9 items-center justify-center gap-1.5 px-4 text-xs font-medium rounded-full bg-gradient-to-r from-[var(--av-accent-blue)] to-[#4f46e5] text-white shadow-[0_6px_20px_-6px_rgba(37,99,235,0.7)] hover:brightness-110 transition-all"
                >
                  <span>Create Account</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.03] text-[var(--av-text-secondary)] hover:text-white hover:border-white/[0.2]"
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </Container>
      </header>

      <MobileDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}
