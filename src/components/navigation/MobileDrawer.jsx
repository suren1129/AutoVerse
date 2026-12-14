import { useEffect, useMemo } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Heart, LogIn, LogOut, ShieldCheck, User, UserPlus, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { PRIMARY_NAV_ITEMS, ROUTES } from '@/constants/navigation';
import { useWishlist } from '@/hooks/useWishlist';
import { useCompare } from '@/hooks/useCompare';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/utils/cn';

const GUEST_DRAWER_LINKS = [
  { label: 'Overview', hash: '#overview' },
  { label: 'Showroom', hash: '#showroom' },
  { label: 'Compare', hash: '#compare-preview' },
  { label: 'AI Advisor', hash: '#advisor-preview' },
  { label: 'Tools', hash: '#tools-preview' },
];

export function MobileDrawer({ isOpen, onClose }) {
  const { wishlistCount } = useWishlist();
  const { compareCount } = useCompare();
  const { isAuthenticated, isAdmin, user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const authNavItems = useMemo(
    () => PRIMARY_NAV_ITEMS.filter((item) => item.path !== ROUTES.HOME),
    []
  );

  const firstName =
    user?.user_metadata?.full_name?.trim().split(/\s+/)[0] ||
    user?.email?.split('@')[0] ||
    'Account';

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleSignOut = async () => {
    await signOut();
    onClose();
    navigate(ROUTES.HOME);
  };

  const handleGuestSectionClick = (e, hash) => {
    onClose();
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
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.nav
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative ml-auto flex h-full w-full max-w-xs flex-col bg-[var(--av-bg-charcoal)] border-l border-[var(--av-border-default)] p-6"
          >
            <div className="flex items-center justify-between pb-6 border-b border-[var(--av-border-subtle)]">
              <span className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--av-text-muted)]">
                Navigation
              </span>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] text-[var(--av-text-secondary)] hover:text-white hover:border-[var(--av-border-strong)]"
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <ul className="mt-6 flex flex-col gap-1">
              {isAuthenticated
                ? authNavItems.map((item) => (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        end={item.end}
                        onClick={onClose}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center justify-between px-3 py-3 text-sm font-medium rounded-[var(--av-radius-sm)] transition-colors',
                            isActive
                              ? 'bg-[var(--av-accent-blue-soft)] text-[var(--av-text-primary)] border border-[var(--av-border-accent)]'
                              : 'text-[var(--av-text-secondary)] hover:text-white hover:bg-white/[0.04]'
                          )
                        }
                      >
                        <span>{item.label}</span>
                        {item.path === ROUTES.COMPARE && compareCount > 0 && (
                          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--av-accent-blue)] px-1.5 font-mono text-[10px] text-white">
                            {compareCount}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  ))
                : GUEST_DRAWER_LINKS.map((item) => (
                    <li key={item.hash}>
                      <Link
                        to={`${ROUTES.HOME}${item.hash}`}
                        onClick={(e) => handleGuestSectionClick(e, item.hash)}
                        className="flex items-center justify-between px-3 py-3 text-sm font-medium rounded-[var(--av-radius-sm)] text-[var(--av-text-secondary)] hover:text-white hover:bg-white/[0.04] transition-colors"
                      >
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  ))}
            </ul>

            <div className="mt-auto pt-6 border-t border-[var(--av-border-subtle)] flex flex-col gap-2">
              {isAuthenticated ? (
                <>
                  {isAdmin && (
                    <NavLink
                      to={ROUTES.ADMIN}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 px-3 py-2.5 text-sm rounded-[var(--av-radius-sm)] transition-colors',
                          isActive
                            ? 'bg-[var(--av-accent-blue-soft)] text-white'
                            : 'text-[var(--av-accent-ice)] hover:text-white hover:bg-white/[0.04]'
                        )
                      }
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      <span>Admin Console</span>
                    </NavLink>
                  )}

                  <NavLink
                    to={ROUTES.WISHLIST}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 px-3 py-2.5 text-sm rounded-[var(--av-radius-sm)] transition-colors',
                        isActive
                          ? 'bg-white/[0.08] text-white'
                          : 'text-[var(--av-text-secondary)] hover:text-white hover:bg-white/[0.04]'
                      )
                    }
                  >
                    <Heart className="h-4 w-4" aria-hidden="true" />
                    <span>Wishlist</span>
                    {wishlistCount > 0 && (
                      <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--av-accent-violet)] px-1.5 font-mono text-[10px] text-white">
                        {wishlistCount}
                      </span>
                    )}
                  </NavLink>

                  <NavLink
                    to={ROUTES.PROFILE}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 px-3 py-2.5 text-sm rounded-[var(--av-radius-sm)] transition-colors',
                        isActive
                          ? 'bg-white/[0.08] text-white'
                          : 'text-[var(--av-text-secondary)] hover:text-white hover:bg-white/[0.04]'
                      )
                    }
                  >
                    <User className="h-4 w-4 text-[var(--av-accent-blue-bright)]" aria-hidden="true" />
                    <span className="truncate">{firstName} · Profile</span>
                  </NavLink>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex items-center gap-3 px-3 py-2.5 text-sm rounded-[var(--av-radius-sm)] text-[var(--av-text-secondary)] hover:text-white hover:bg-white/[0.04] transition-colors cursor-pointer text-left"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link
                    to={ROUTES.LOGIN}
                    onClick={onClose}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[var(--av-radius-sm)] border border-[var(--av-border-default)] text-xs font-medium text-[var(--av-text-primary)] hover:border-[var(--av-border-accent)]"
                  >
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign In</span>
                  </Link>
                  <Link
                    to={ROUTES.REGISTER}
                    onClick={onClose}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[var(--av-radius-sm)] bg-[var(--av-accent-blue)] text-xs font-medium text-white hover:bg-[var(--av-accent-blue-bright)]"
                  >
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Join</span>
                  </Link>
                </div>
              )}
            </div>
          </motion.nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
